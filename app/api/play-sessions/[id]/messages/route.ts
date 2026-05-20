// GET /api/play-sessions/[id]/messages — PlayMessage 커서 기반 페이지네이션
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withDynamicHandler } from "@/lib/api-handler";
import { requireAuth } from "@/lib/rbac";
import { Prisma } from "@prisma/client";

export const GET = withDynamicHandler<{ id: string }>(
  async (req: NextRequest, context) => {
    const user = await requireAuth();
    const { id } = await context.params;

    const session = await prisma.playSession.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!session) {
      return NextResponse.json({ error: "세션을 찾을 수 없습니다." }, { status: 404 });
    }
    if (session.userId !== user.id) {
      return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
    }

    const { searchParams } = req.nextUrl;
    const cursor = searchParams.get("cursor") ?? null;
    const limitRaw = parseInt(searchParams.get("limit") ?? "30", 10) || 30;
    const limit = Math.min(100, Math.max(1, limitRaw));

    let whereClause: Prisma.PlayMessageWhereInput = { sessionId: id };

    if (cursor) {
      const cursorMsg = await prisma.playMessage.findUnique({
        where: { id: cursor },
        select: { createdAt: true },
      });
      if (cursorMsg) {
        whereClause = { sessionId: id, createdAt: { lt: cursorMsg.createdAt } };
      }
    }

    const rows = await prisma.playMessage.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const sliced = hasMore ? rows.slice(0, limit) : rows;
    const messages = sliced.reverse().map((m) => ({
      id: m.id,
      sessionId: m.sessionId,
      role: m.role,
      content: m.content,
      choices: m.choices
        ? (() => {
            try {
              return JSON.parse(m.choices) as string[];
            } catch {
              return null;
            }
          })()
        : null,
      createdAt: m.createdAt.toISOString(),
    }));

    return NextResponse.json({
      messages,
      hasMore,
      nextCursor: hasMore && messages.length > 0 ? messages[0].id : null,
    });
  }
);
