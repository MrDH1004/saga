// POST /api/stories/[id]/play-stream
// SSE 스트리밍 스토리 플레이 응답 API
// chunk 이벤트: { type:"chunk", text:"..." }  ← [STORY] 섹션 내용만
// done  이벤트: { type:"done", storyContent, rawStatus, choices, endingId? }
// prefetchId 있으면 캐시에서 즉시 반환 (프리페치 히트)
// --resume + stream-json 방식으로 세션 재개. 만료 시 createClaudeSession 폴백.
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { createClaudeSession, resumeClaudeSession } from "@/lib/ai/claude";
import { withDynamicHandler } from "@/lib/api-handler";
import { getPrefetchPromise, deletePrefetchEntry } from "@/lib/play-prefetch-cache";
import { createSSEStream } from "@/lib/ai/sse";
import { checkAndSummarize } from "@/lib/ai/summarize";
import {
  parseAIResponseServer,
  parseCustomStatsUpdate,
  matchMediaFromScene,
  checkEndingConditions,
  type StatDef,
  type EndingDef,
  type MediaItemRef,
} from "@/lib/ai/playParser";
import {
  buildPlaySystemPrompt,
  type PlayerSetup,
  type CurrentStatus,
} from "@/lib/ai/playPromptBuilder";

export const POST = withDynamicHandler(async (req: NextRequest, context) => {
  const { id } = await context.params;
  const user = await requireAuth();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return new Response("Bad Request", { status: 400 });
  }

  const {
    userMessage,
    chapterTitle,
    chapterContent,
    playerSetup,
    currentStatus,
    turnCount,
    model,
    prefetchId,
    prefetchedChoice,
    playSessionId,
  } = body as Record<string, unknown>;

  if (typeof userMessage !== "string" || !userMessage.trim()) {
    return new Response("userMessage required", { status: 400 });
  }

  // ─── 프리페치 캐시 히트 확인 ──────────────────────────────────────────────
  if (typeof prefetchId === "string" && typeof prefetchedChoice === "string") {
    const cached = getPrefetchPromise(prefetchId, prefetchedChoice);
    if (cached) {
      try {
        const fullText = await cached;
        deletePrefetchEntry(prefetchId);
        const parsed = parseAIResponseServer(fullText);

        return createSSEStream(async (ctrl) => {
          const CHUNK = 20;
          for (let i = 0; i < parsed.storyContent.length; i += CHUNK) {
            ctrl.send({ type: "chunk", text: parsed.storyContent.slice(i, i + CHUNK) });
          }
          ctrl.send({ type: "done", ...parsed });
          ctrl.close();
        });
      } catch (e) {
        console.error("[play-stream] 프리페치 캐시 오류:", e);
      }
    }
  }
  // ──────────────────────────────────────────────────────────────────────────

  const story = await prisma.story.findUnique({
    where: { id },
    select: {
      id: true,
      authorId: true,
      visibility: true,
      title: true,
      genre: true,
      description: true,
      storyInfo: true,
      exampleDialogs: true,
      startContext: true,
      promptTemplate: true,
      maxOutput: true,
      statDefs: {
        include: { levels: { orderBy: { sortOrder: "asc" } } },
        orderBy: { sortOrder: "asc" },
      },
      endings: {
        include: { conditions: true },
        orderBy: { sortOrder: "asc" },
      },
      mediaItems: {
        select: { id: true, category: true, situation: true, imageUrl: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!story) return new Response("Not Found", { status: 404 });
  if (story.visibility !== "PUBLIC" && story.authorId !== user.id) {
    return new Response("Forbidden", { status: 403 });
  }

  const setup = playerSetup as PlayerSetup | undefined;
  const status = currentStatus as CurrentStatus | undefined;
  const turn = typeof turnCount === "number" ? turnCount : 0;

  const statDefs = story.statDefs as unknown as StatDef[];
  const endingDefs = story.endings as unknown as EndingDef[];
  const mediaItems = story.mediaItems as unknown as MediaItemRef[];

  const currentCustomStats: Record<string, number> = status?.customStats ?? {};

  const systemPrompt = buildPlaySystemPrompt({
    story: {
      title: story.title,
      genre: story.genre,
      description: story.description,
      storyInfo: story.storyInfo,
      exampleDialogs: story.exampleDialogs,
      startContext: story.startContext,
      promptTemplate: story.promptTemplate,
    },
    setup,
    status,
    statDefs,
    mediaItems,
    chapterTitle: typeof chapterTitle === "string" ? chapterTitle : "",
    chapterContent: typeof chapterContent === "string" ? chapterContent : "",
    turn,
  });

  const resolvedModel = typeof model === "string" ? model : undefined;
  const resolvedPlaySessionId =
    typeof playSessionId === "string" ? playSessionId : null;

  // PlaySession의 claudeSessionId 및 줄거리 조회 (playSessionId가 있을 때만)
  let existingClaudeSessionId: string | undefined;
  let previousSummary: string | undefined;

  if (resolvedPlaySessionId) {
    const playSession = await prisma.playSession.findUnique({
      where: { id: resolvedPlaySessionId },
      select: {
        userId: true,
        claudeSessionId: true,
        summary: { select: { summary: true } },
      },
    });

    if (playSession && playSession.userId === user.id) {
      existingClaudeSessionId = playSession.claudeSessionId ?? undefined;
      previousSummary = playSession.summary?.summary ?? undefined;
    }
  }

  return createSSEStream(async (ctrl) => {
    /**
     * stream-json 출력에서 [STORY] 블록을 파싱·스트리밍하고 done 이벤트를 전송
     */
    async function handleDone(rawFull: string, newClaudeSessionId: string): Promise<void> {
      // claudeSessionId가 변경됐으면 PlaySession DB 업데이트
      if (
        resolvedPlaySessionId &&
        newClaudeSessionId &&
        newClaudeSessionId !== existingClaudeSessionId
      ) {
        await prisma.playSession.update({
          where: { id: resolvedPlaySessionId },
          data: { claudeSessionId: newClaudeSessionId },
        }).catch((e: unknown) => {
          console.error("[play-stream] claudeSessionId 저장 오류:", e);
        });
      }

      const parsed = parseAIResponseServer(rawFull);

      const updatedCustomStats =
        statDefs.length > 0
          ? parseCustomStatsUpdate(rawFull, currentCustomStats, statDefs)
          : currentCustomStats;

      let triggeredEndingId: string | undefined;
      if (endingDefs.length > 0 && turn % 5 === 0 && turn > 0) {
        const triggered = checkEndingConditions(endingDefs, updatedCustomStats, turn);
        if (triggered) {
          triggeredEndingId = triggered.id;
          if (triggered.epilogue) {
            parsed.storyContent = parsed.storyContent + "\n\n" + triggered.epilogue;
          }
        }
      }

      const matchedMediaUrl = matchMediaFromScene(rawFull, mediaItems) ?? undefined;

      ctrl.send({
        type: "done",
        ...parsed,
        customStats: updatedCustomStats,
        endingId: triggeredEndingId,
        mediaUrl: matchedMediaUrl,
      });

      // 20턴 자동 요약 (비동기, await 없음)
      if (resolvedPlaySessionId) {
        void checkAndSummarize("PLAY", resolvedPlaySessionId);
      }

      ctrl.close();
    }

    /**
     * stream-json 방식의 onChunk에서 [STORY] 블록만 추출해 전송
     */
    let storyStarted = false;
    let storyEnded = false;
    let storyBuf = "";

    function handleChunk(chunk: string): void {
      if (storyEnded) return;
      storyBuf += chunk;

      if (!storyStarted) {
        const idx = storyBuf.indexOf("[STORY]");
        if (idx === -1) {
          if (storyBuf.length > 7) storyBuf = storyBuf.slice(-7);
          return;
        }
        storyStarted = true;
        storyBuf = storyBuf.slice(idx + 7);
      }

      const endIdx = storyBuf.indexOf("/STORY]");
      if (endIdx !== -1) {
        storyEnded = true;
        const toSend = storyBuf.slice(0, endIdx);
        if (toSend) ctrl.send({ type: "chunk", text: toSend });
        storyBuf = "";
        return;
      }

      const safeLen = storyBuf.length - 8;
      if (safeLen > 0) {
        ctrl.send({ type: "chunk", text: storyBuf.slice(0, safeLen) });
        storyBuf = storyBuf.slice(safeLen);
      }
    }

    /**
     * handleDone 앞에 남은 storyBuf 플러시
     */
    async function handleDoneWithFlush(
      rawFull: string,
      newClaudeSessionId: string
    ): Promise<void> {
      if (storyStarted && !storyEnded && storyBuf.length > 0) {
        ctrl.send({ type: "chunk", text: storyBuf });
        storyBuf = "";
      }
      await handleDone(rawFull, newClaudeSessionId);
    }

    /**
     * createClaudeSession 폴백 실행
     */
    async function runCreateSession(fallbackSummary?: string): Promise<void> {
      storyStarted = false;
      storyEnded = false;
      storyBuf = "";

      await createClaudeSession({
        systemPrompt,
        previousSummary: fallbackSummary,
        firstMessage: userMessage as string,
        model: resolvedModel,
        signal: ctrl.signal,
        onChunk: handleChunk,
        onDone: handleDoneWithFlush,
        onError: (err) => ctrl.error(err.message),
      });
    }

    // claudeSessionId가 있으면 resume 시도, 없으면 신규 생성
    if (existingClaudeSessionId) {
      await resumeClaudeSession({
        claudeSessionId: existingClaudeSessionId,
        message: userMessage as string,
        model: resolvedModel,
        signal: ctrl.signal,
        onChunk: handleChunk,
        onDone: handleDoneWithFlush,
        onError: (err) => ctrl.error(err.message),
        onSessionExpired: async () => {
          console.warn(
            `[play-stream] 세션 만료, 신규 세션으로 폴백: ${existingClaudeSessionId}`
          );
          // 최신 줄거리 재조회
          let latestSummary = previousSummary;
          if (resolvedPlaySessionId) {
            const rec = await prisma.conversationSummary.findUnique({
              where: { playSessionId: resolvedPlaySessionId },
              select: { summary: true },
            });
            latestSummary = rec?.summary ?? previousSummary;
          }
          await runCreateSession(latestSummary);
        },
      });
    } else {
      await runCreateSession(previousSummary);
    }
  });
});
