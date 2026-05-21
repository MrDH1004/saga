// POST /api/chat/sessions/[sessionId]/summarize
// 채팅 세션 대화 줄거리 수동 생성 트리거
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { summarizeChatSession } from "@/lib/ai/summarize";

type Params = { sessionId: string };

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<Params> }
) {
  const user = await requireAuth().catch(() => null);
  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { sessionId } = await ctx.params;

  // 세션 존재 + 소유권 확인
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
    select: { id: true, userId: true },
  });

  if (!session) {
    return NextResponse.json(
      { error: "세션을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  if (session.userId !== user.id) {
    return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
  }

  try {
    await summarizeChatSession(sessionId);
  } catch (err) {
    console.error("[summarize/chat] 줄거리 생성 오류:", err);
    return NextResponse.json(
      { error: "줄거리 생성에 실패했습니다." },
      { status: 500 }
    );
  }

  // 저장된 줄거리 반환
  const saved = await prisma.conversationSummary.findUnique({
    where: { chatSessionId: sessionId },
    select: { summary: true, turnCount: true, lastSummarizedAt: true },
  });

  return NextResponse.json({
    summary: saved?.summary ?? "",
    turnCount: saved?.turnCount ?? 0,
    lastSummarizedAt: saved?.lastSummarizedAt?.toISOString() ?? null,
  });
}
