// 스토리 목록 조회 / 생성 API
// GET  /api/stories  — 공개 목록 조회 (인증 불필요)
// POST /api/stories  — 스토리 생성 (로그인 필요)
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withHandler } from "@/lib/api-handler";
import { requireAuth } from "@/lib/rbac";
import { validateStoryCreate } from "@/lib/validators/story";
import {
  serializeStoryList,
  serializeStoryDetail,
  storyDetailInclude,
  StoryWithCountAndAuthor,
  StoryWithFullRelations,
} from "@/lib/serializers/story";
import { generateAndSaveFactionPresets } from "@/lib/ai/factionPresets";

// ─────────────────────────────────────────────
// 허용 상수 (GET 필터 파라미터 검증용)
// ─────────────────────────────────────────────
const ALLOWED_STATUSES = ["ONGOING", "COMPLETED", "HIATUS"] as const;

// ─────────────────────────────────────────────
// GET /api/stories
// ─────────────────────────────────────────────
export const GET = withHandler(async (req: NextRequest) => {
  const { searchParams } = req.nextUrl;

  // 페이지네이션 — limit 미전달 또는 0이면 전체 조회
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limitRaw = parseInt(searchParams.get("limit") ?? "0", 10);
  const limit = limitRaw > 0 ? limitRaw : undefined;
  const skip = limit ? (page - 1) * limit : 0;

  // 필터 파라미터
  const statusParam = searchParams.get("status");
  const genreParam = searchParams.get("genre");
  const qParam = searchParams.get("q");
  const sortParam = searchParams.get("sort"); // "latest" | "popular"

  // WHERE 조건 구성 (visibility는 항상 PUBLIC 고정)
  const where: Prisma.StoryWhereInput = {
    visibility: "PUBLIC",
  };

  if (statusParam) {
    // 허용된 status 값만 필터에 적용 (화이트리스트 검증)
    if (!ALLOWED_STATUSES.includes(statusParam as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json(
        { error: `status는 ${ALLOWED_STATUSES.join(", ")} 중 하나여야 합니다.`, field: "status" },
        { status: 400 }
      );
    }
    where.status = statusParam;
  }

  // genre LIKE 검색 — SQLite는 mode: insensitive 미지원이므로 contains만 사용
  if (genreParam) {
    where.genre = { contains: genreParam };
  }

  // 제목 검색
  if (qParam) {
    where.title = { contains: qParam };
  }

  // 정렬 — popular: 좋아요 수 내림차순, latest(기본): 최신순
  const orderBy: Prisma.StoryOrderByWithRelationInput =
    sortParam === "popular"
      ? { likes: { _count: "desc" } }
      : { createdAt: "desc" };

  // 목록 + 전체 카운트 병렬 조회
  const [stories, total] = await Promise.all([
    prisma.story.findMany({
      where,
      orderBy,
      skip,
      ...(limit !== undefined && { take: limit }),
      include: {
        author: {
          select: {
            id: true,
            nickname: true,
            profileImage: true,
          },
        },
        _count: {
          select: {
            likes: true,
            bookmarks: true,
            chapters: true,
          },
        },
      },
    }),
    prisma.story.count({ where }),
  ]);

  return NextResponse.json({
    stories: (stories as StoryWithCountAndAuthor[]).map(serializeStoryList),
    pagination: {
      page,
      limit: limit ?? total,
      total,
      totalPages: limit ? Math.ceil(total / limit) : 1,
    },
  });
});

// ─────────────────────────────────────────────
// POST /api/stories
// ─────────────────────────────────────────────
export const POST = withHandler(async (req: NextRequest) => {
  // 인증 필수
  const user = await requireAuth();

  // 요청 바디 파싱
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "요청 본문을 파싱할 수 없습니다." },
      { status: 400 }
    );
  }

  // 유효성 검증 (실패 시 400 throw)
  const input = validateStoryCreate(body);

  // 확장 필드 (Phase 1·4) — validator 밖에서 직접 추출
  const rawBody = body as Record<string, unknown>;
  const prologue   = typeof rawBody.prologue      === "string" ? rawBody.prologue.trim()      : undefined;
  const storyInfo  = typeof rawBody.storyInfo     === "string" ? rawBody.storyInfo.trim()      : undefined;
  const startCtx   = typeof rawBody.startContext  === "string" ? rawBody.startContext.trim()   : undefined;
  const playGuide  = typeof rawBody.playGuide     === "string" ? rawBody.playGuide.trim()      : undefined;
  const tagline    = typeof rawBody.tagline       === "string" ? rawBody.tagline.trim()        : undefined;
  const promptTpl  = typeof rawBody.promptTemplate === "string" ? rawBody.promptTemplate        : undefined;
  const exDialogs  = Array.isArray(rawBody.exampleDialogs) ? rawBody.exampleDialogs : undefined;
  const hashtags   = Array.isArray(rawBody.hashtags) ? rawBody.hashtags as string[] : undefined;

  // genre/tags → JSON 문자열로 저장
  try {
    const created = await prisma.$transaction(async (tx) => {
      const story = await tx.story.create({
        data: {
          title: input.title,
          description: input.description,
          genre: JSON.stringify(input.genre),
          tags: JSON.stringify(input.tags),
          status: input.status,
          visibility: input.visibility,
          coverImage: input.coverImage,
          authorId: user.id,
          // 확장 필드
          ...(prologue      !== undefined && { prologue }),
          ...(storyInfo     !== undefined && { storyInfo }),
          ...(startCtx      !== undefined && { startContext: startCtx }),
          ...(playGuide     !== undefined && { playGuide }),
          ...(tagline       !== undefined && { tagline }),
          ...(promptTpl     !== undefined && { promptTemplate: promptTpl }),
          ...(exDialogs     !== undefined && { exampleDialogs: JSON.stringify(exDialogs) }),
          ...(hashtags      !== undefined && { hashtags: JSON.stringify(hashtags) }),
        },
        include: storyDetailInclude,
      });

      // 1화 자동 생성 — prologue가 있으면 내용으로, 없으면 빈 시작 텍스트
      await tx.chapter.create({
        data: {
          storyId: story.id,
          title: "1화: 시작",
          content: prologue ?? `${input.title}의 이야기가 시작됩니다.`,
          orderIndex: 0,
          isPublished: true,
        },
      });

      return story;
    });

    // 세력 프리셋 AI 생성 — 백그라운드 실행 (response 블로킹 없음)
    generateAndSaveFactionPresets(created.id).catch(() => {/* 실패 무시 */});

    return NextResponse.json(
      serializeStoryDetail(created as StoryWithFullRelations),
      { status: 201 }
    );
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "중복된 데이터가 존재합니다." },
        { status: 400 }
      );
    }
    throw err;
  }
});
