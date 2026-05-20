// POST /api/stories/[id]/play-stream
// SSE 스트리밍 스토리 플레이 응답 API
// chunk 이벤트: { type:"chunk", text:"..." }  ← [STORY] 섹션 내용만
// done  이벤트: { type:"done", storyContent, rawStatus, choices, endingId? }
// prefetchId 있으면 캐시에서 즉시 반환 (프리페치 히트)
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { streamClaude } from "@/lib/ai/claude";
import { withDynamicHandler } from "@/lib/api-handler";
import { getPrefetchPromise, deletePrefetchEntry } from "@/lib/play-prefetch-cache";
import { createSSEStream } from "@/lib/ai/sse";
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
      id: true, authorId: true, visibility: true,
      title: true, genre: true, description: true,
      storyInfo: true, exampleDialogs: true, startContext: true,
      promptTemplate: true, maxOutput: true,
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

  const setup  = playerSetup as PlayerSetup | undefined;
  const status = currentStatus as CurrentStatus | undefined;
  const turn   = typeof turnCount === "number" ? turnCount : 0;

  const statDefs   = story.statDefs as unknown as StatDef[];
  const endingDefs = story.endings  as unknown as EndingDef[];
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
    chapterTitle:   typeof chapterTitle   === "string" ? chapterTitle   : "",
    chapterContent: typeof chapterContent === "string" ? chapterContent : "",
    turn,
  });

  const resolvedModel = typeof model === "string" ? model : undefined;

  return createSSEStream(async (ctrl) => {
    let storyStarted = false;
    let storyEnded   = false;
    let storyBuf     = "";

    await streamClaude({
      systemPrompt,
      messages: [{ role: "user", content: userMessage }],
      model: resolvedModel,
      signal: ctrl.signal,
      onChunk: (chunk) => {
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
      },
      onDone: (rawFull) => {
        if (storyStarted && !storyEnded && storyBuf.length > 0) {
          ctrl.send({ type: "chunk", text: storyBuf });
        }

        const parsed = parseAIResponseServer(rawFull);

        const updatedCustomStats = statDefs.length > 0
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
        ctrl.close();
      },
      onError: (err) => ctrl.error(err.message),
    });
  });
});
