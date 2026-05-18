// 스토리 미디어 이미지 API
// GET  /api/stories/:id/media          — 미디어 목록 조회
// POST /api/stories/:id/media          — 한국어 프롬프트로 이미지 생성 + DB 저장
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { generateAndSaveImage } from "@/lib/ai/imageGen";
import { checkSdHealth } from "@/lib/ai/sdwebui";

type Params = { params: { id: string } };

// ─────────────────────────────────────────────
// GET: 미디어 목록
// ─────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAuth();

    const items = await prisma.storyMedia.findMany({
      where: { storyId: params.id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(items);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[media GET]", e);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}

// ─────────────────────────────────────────────
// POST: 이미지 생성
// Body: { category, situation, prompt, width?, height?, negativePrompt? }
// ─────────────────────────────────────────────
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();

    // 소유자 또는 ADMIN만 생성 가능
    const story = await prisma.story.findUnique({
      where: { id: params.id },
      select: { authorId: true },
    });

    if (!story) {
      return NextResponse.json({ error: "스토리를 찾을 수 없습니다" }, { status: 404 });
    }

    if (story.authorId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "권한이 없습니다" }, { status: 403 });
    }

    // SD 서버 연결 확인
    const sdAlive = await checkSdHealth();
    if (!sdAlive) {
      return NextResponse.json(
        { error: "Stable Diffusion 서버에 연결할 수 없습니다 (http://localhost:7860)" },
        { status: 503 }
      );
    }

    const body = await req.json() as {
      category: string;
      situation: string;
      prompt: string;
      width?: number;
      height?: number;
      negativePrompt?: string;
    };

    if (!body.category?.trim() || !body.situation?.trim() || !body.prompt?.trim()) {
      return NextResponse.json(
        { error: "category, situation, prompt 는 필수입니다" },
        { status: 400 }
      );
    }

    const media = await generateAndSaveImage({
      storyId: params.id,
      category: body.category.trim(),
      situation: body.situation.trim(),
      koreanPrompt: body.prompt.trim(),
      width: body.width,
      height: body.height,
      negativePrompt: body.negativePrompt,
    });

    return NextResponse.json(media, { status: 201 });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[media POST]", e);
    const msg = e instanceof Error ? e.message : "서버 오류";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
