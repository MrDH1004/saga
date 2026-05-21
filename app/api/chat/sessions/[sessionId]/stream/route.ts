// POST /api/chat/sessions/[sessionId]/stream
// SSE 스트리밍 채팅 응답 API
// chunk 이벤트: { type:"chunk", text:"..." }
// done  이벤트: { type:"done", userMessageId, assistantMessageId }
// --resume + stream-json 방식으로 세션 재개. 만료 시 createClaudeSession 폴백.
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { createClaudeSession, resumeClaudeSession } from "@/lib/ai/claude";
import {
  buildCharacterSystemPrompt,
  detectKeywords,
  buildKeywordContext,
  buildUserNoteLayer,
} from "@/lib/ai/promptBuilder";
import { checkAndSummarize } from "@/lib/ai/summarize";
import { createSSEStream } from "@/lib/ai/sse";

type Params = { sessionId: string };

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<Params> }
) {
  const user = await requireAuth().catch(() => null);
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { sessionId } = await ctx.params;

  // 세션 + 소유권 확인 (claudeSessionId 포함)
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      characterId: true,
      model: true,
      claudeSessionId: true,
      summary: { select: { summary: true } },
    },
  });
  if (!session) return new Response("Not Found", { status: 404 });
  if (session.userId !== user.id) return new Response("Forbidden", { status: 403 });

  // null 체크 완료 — 클로저 내에서 안전하게 사용하기 위해 non-null 변수로 캡처
  const validSession = session;

  // 요청 바디
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  const content =
    typeof (body as Record<string, unknown>).content === "string"
      ? ((body as Record<string, unknown>).content as string).trim()
      : "";
  if (!content) return new Response("content required", { status: 400 });

  const userNote =
    typeof (body as Record<string, unknown>).userNote === "string"
      ? ((body as Record<string, unknown>).userNote as string)
      : "";

  // USER 메시지 DB 저장
  const userMessage = await prisma.message.create({
    data: { sessionId, role: "USER", content },
  });

  // 캐릭터 정보 + 키워드 조회
  const character = await prisma.character.findUnique({
    where: { id: session.characterId },
    select: {
      name: true,
      description: true,
      personality: true,
      backgroundStory: true,
      firstMessage: true,
      tags: true,
      keywords: { select: { keyword: true, content: true } },
    },
  });

  if (!character) return new Response("Character not found", { status: 404 });

  let parsedTags: string[] = [];
  try {
    const t: unknown = JSON.parse(character.tags);
    if (Array.isArray(t))
      parsedTags = t.filter((x): x is string => typeof x === "string");
  } catch {
    parsedTags = [];
  }

  const matchedContents = detectKeywords(content, character.keywords);
  const keywordBlock = buildKeywordContext(matchedContents);
  const userNoteBlock = buildUserNoteLayer(userNote);

  let systemPrompt = buildCharacterSystemPrompt({
    name: character.name,
    description: character.description,
    personality: character.personality,
    backgroundStory: character.backgroundStory,
    firstMessage: character.firstMessage,
    tags: parsedTags,
  });
  if (keywordBlock) systemPrompt += `\n\n${keywordBlock}`;
  if (userNoteBlock) systemPrompt += `\n\n${userNoteBlock}`;

  const previousSummary = validSession.summary?.summary ?? undefined;
  const existingClaudeSessionId = validSession.claudeSessionId ?? undefined;

  // ─── SSE 스트림 생성 ──────────────────────────────────────────────
  return createSSEStream(async (ctrl) => {
    /**
     * 응답 완료 공통 핸들러
     * DB에 ASSISTANT 메시지를 저장하고 done 이벤트를 전송
     */
    async function handleDone(
      fullText: string,
      newClaudeSessionId: string
    ): Promise<void> {
      try {
        // claudeSessionId가 변경됐으면 DB 업데이트
        if (newClaudeSessionId && newClaudeSessionId !== existingClaudeSessionId) {
          await prisma.chatSession.update({
            where: { id: sessionId },
            data: {
              claudeSessionId: newClaudeSessionId,
              updatedAt: new Date(),
            },
          });
        } else {
          await prisma.chatSession.update({
            where: { id: sessionId },
            data: { updatedAt: new Date() },
          });
        }

        const assistantMessage = await prisma.message.create({
          data: { sessionId, role: "ASSISTANT", content: fullText.trim() },
        });

        ctrl.send({
          type: "done",
          userMessageId: userMessage.id,
          assistantMessageId: assistantMessage.id,
          assistantContent: fullText.trim(),
          createdAt: assistantMessage.createdAt.toISOString(),
        });

        // 20턴 자동 요약 (비동기, await 없음)
        void checkAndSummarize("CHAT", sessionId);
      } catch (e) {
        console.error("[chat/stream] DB 저장 오류:", e);
        ctrl.send({ type: "error", message: String(e) });
      }
      ctrl.close();
    }

    /**
     * createClaudeSession 폴백 실행
     * 세션 만료 또는 첫 메시지일 때 호출
     */
    async function runCreateSession(): Promise<void> {
      await createClaudeSession({
        systemPrompt,
        previousSummary,
        firstMessage: content,
        model: validSession.model,
        signal: ctrl.signal,
        onChunk: (chunk) => ctrl.send({ type: "chunk", text: chunk }),
        onDone: handleDone,
        onError: (err) => ctrl.error(err.message),
      });
    }

    // claudeSessionId가 있으면 resume 시도, 없으면 신규 생성
    if (existingClaudeSessionId) {
      await resumeClaudeSession({
        claudeSessionId: existingClaudeSessionId,
        message: content,
        model: validSession.model,
        signal: ctrl.signal,
        onChunk: (chunk) => ctrl.send({ type: "chunk", text: chunk }),
        onDone: handleDone,
        onError: (err) => ctrl.error(err.message),
        onSessionExpired: async () => {
          // 세션 만료 → 이전 줄거리 포함해서 신규 세션으로 폴백
          console.warn(
            `[chat/stream] 세션 만료, 신규 세션으로 폴백: ${existingClaudeSessionId}`
          );
          // DB에서 최신 줄거리 재조회 (이미 session에 있지만 명시적으로)
          const latestSummary = await prisma.conversationSummary.findUnique({
            where: { chatSessionId: sessionId },
            select: { summary: true },
          });
          await createClaudeSession({
            systemPrompt,
            previousSummary: latestSummary?.summary ?? previousSummary,
            firstMessage: content,
            model: validSession.model,
            signal: ctrl.signal,
            onChunk: (chunk) => ctrl.send({ type: "chunk", text: chunk }),
            onDone: handleDone,
            onError: (err) => ctrl.error(err.message),
          });
        },
      });
    } else {
      await runCreateSession();
    }
  });
}
