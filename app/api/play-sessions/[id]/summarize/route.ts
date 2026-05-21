// POST /api/play-sessions/[id]/summarize
// 플레이 세션 대화 줄거리 수동 생성 트리거
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { summarizePlaySession } from "@/lib/ai/summarize";

type Params = { id: string };

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<Params> }
) {
  const user = await requireAuth().catch(() => null);
  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { id } = await ctx.params;

  // 세션 존재 + 소유권 확인
  const playSession = await prisma.playSession.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!playSession) {
    return NextResponse.json(
      { error: "플레이 세션을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  if (playSession.userId !== user.id) {
    return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
  }

  try {
    await summarizePlaySession(id);
  } catch (err) {
    console.error("[summarize/play] 줄거리 생성 오류:", err);
    return NextResponse.json(
      { error: "줄거리 생성에 실패했습니다." },
      { status: 500 }
    );
  }

  // 저장된 줄거리 반환
  const saved = await prisma.conversationSummary.findUnique({
    where: { playSessionId: id },
    select: { summary: true, turnCount: true, lastSummarizedAt: true },
  });

  return NextResponse.json({
    summary: saved?.summary ?? "",
    turnCount: saved?.turnCount ?? 0,
    lastSummarizedAt: saved?.lastSummarizedAt?.toISOString() ?? null,
  });
}
