// POST /api/ai/story-profile
// 스토리 각 항목별 AI 자동 생성
// type: "title" | "description" | "storyInfo" | "exampleDialogs"
//       | "prologue" | "startContext" | "playGuide"
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { askClaude } from "@/lib/ai/claude";

type GenerateType =
  | "title"
  | "tagline"
  | "description"
  | "storyInfo"
  | "exampleDialogs"
  | "prologue"
  | "startContext"
  | "playGuide";

function buildPrompt(
  type: GenerateType,
  ctx: { title: string; genre: string; description: string; storyInfo: string }
): { system: string; prompt: string } {
  const genreStr = ctx.genre || "판타지";
  const titleStr = ctx.title || "(제목 미정)";
  const descStr = ctx.description || "";
  const infoStr = ctx.storyInfo || "";

  const contextBlock = `스토리 제목: ${titleStr}\n장르: ${genreStr}${descStr ? `\n스토리 설명: ${descStr}` : ""}${infoStr ? `\n세계관 정보: ${infoStr.slice(0, 300)}` : ""}`;

  switch (type) {
    case "title":
      return {
        system: "당신은 창의적인 웹소설 제목 작가입니다. 결과만 출력하세요. 따옴표 없이 제목만.",
        prompt: `장르: ${genreStr}\n${descStr ? `배경: ${descStr}\n` : ""}위 장르의 매력적이고 독창적인 웹소설 제목을 30자 이내로 하나만 만들어주세요.`,
      };

    case "tagline":
      return {
        system: "당신은 웹소설 한줄소개 작가입니다. 결과만 출력하세요. 따옴표 없이 30자 이내 한 문장으로.",
        prompt: `장르: ${genreStr}\n제목: ${titleStr}${descStr ? `\n설명: ${descStr}` : ""}\n\n위 스토리를 독자의 호기심을 자극하는 30자 이내 한 줄 소개로 작성해주세요.`,
      };

    case "description":
      return {
        system: "당신은 웹소설 소개문 작가입니다. 결과만 출력하세요. 마크다운 없이 순수 텍스트로.",
        prompt: `${contextBlock}\n\n위 스토리의 흥미롭고 간결한 상세 설명을 300~500자로 작성해주세요. 독자의 호기심을 자극하는 문체로 작성하세요.`,
      };

    case "storyInfo":
      return {
        system: "당신은 인터랙티브 소설 세계관 설계자입니다. JSON 없이 순수 텍스트로만 답하세요.",
        prompt: `${contextBlock}\n\n위 스토리의 AI 진행용 세계관 정보를 작성해주세요. 포함 사항:\n- 시대/배경 설명\n- 주요 등장인물 (2~3명)\n- 세계관 규칙/특수 설정\n- 분위기/톤\n\n1000~2000자 분량으로 상세하게 작성해주세요.`,
      };

    case "exampleDialogs":
      return {
        system: `당신은 인터랙티브 소설 대화 예시 작가입니다.\nJSON 형식으로만 응답합니다. 설명 없이 JSON 배열만 출력하세요.`,
        prompt: `${contextBlock}\n\n위 스토리에 어울리는 플레이 대화 예시 2개를 JSON 배열로 생성해주세요:\n[\n  {"user": "유저가 입력할 행동/대사 (50자 이내)", "ai": "AI가 응답할 서사 묘사 (200자 이내)"},\n  {"user": "...", "ai": "..."}\n]`,
      };

    case "prologue":
      return {
        system: "당신은 웹소설 도입부 작가입니다. 결과만 출력하세요. 마크다운 없이 순수 텍스트로.",
        prompt: `${contextBlock}\n\n위 스토리의 플레이 오프닝(프롤로그)을 작성해주세요. 플레이어가 처음 접하는 분위기 있는 도입부로, 300~600자로 작성하세요. 현재 시제나 과거 시제로 장면을 생생하게 묘사해주세요.`,
      };

    case "startContext":
      return {
        system: "당신은 인터랙티브 소설 시나리오 작가입니다. 결과만 출력하세요. 마크다운 없이 순수 텍스트로.",
        prompt: `${contextBlock}\n\nAI에게 전달할 시작 상황 설명을 작성해주세요. 유저에게는 보이지 않고 AI만 참고하는 내부 지시문입니다.\n포함 사항:\n- 현재 상황/장소\n- 플레이어 캐릭터의 초기 상태\n- 첫 장면에서 AI가 어떤 분위기로 시작해야 하는지\n\n200~400자로 작성하세요.`,
      };

    case "playGuide":
      return {
        system: "당신은 게임 가이드 작가입니다. 결과만 출력하세요. 마크다운 없이 순수 텍스트로.",
        prompt: `${contextBlock}\n\n플레이어에게 보여줄 플레이 가이드를 작성해주세요.\n포함 사항:\n- 이 스토리를 즐기는 방법\n- 주의사항 또는 추천 플레이 스타일\n- 핵심 목표나 분위기 안내\n\n150~300자로 간결하게 작성하세요.`,
      };

    default:
      throw new Error("Unknown type");
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAuth();
  } catch (e) {
    return e as Response;
  }

  let body: {
    type?: GenerateType;
    genre?: string | string[];
    title?: string;
    description?: string;
    storyInfo?: string;
  } = {};

  try {
    body = (await req.json()) as typeof body;
  } catch { /* ignore */ }

  const type = (body.type ?? "storyInfo") as GenerateType;
  const genreRaw = body.genre ?? "판타지";
  const genreStr = Array.isArray(genreRaw) ? genreRaw.join(", ") : String(genreRaw);

  const ctx = {
    title: body.title ?? "",
    genre: genreStr,
    description: body.description ?? "",
    storyInfo: body.storyInfo ?? "",
  };

  const { system, prompt } = buildPrompt(type, ctx);

  try {
    const raw = await askClaude(system, prompt);

    // exampleDialogs는 JSON 파싱
    if (type === "exampleDialogs") {
      const match = raw.match(/\[[\s\S]*\]/);
      if (!match) throw new Error("JSON array not found");
      const dialogs = JSON.parse(match[0]) as Array<{ user: string; ai: string }>;
      return NextResponse.json({ result: dialogs });
    }

    // title / tagline은 줄바꿈/따옴표 정리
    if (type === "title") {
      return NextResponse.json({ result: raw.trim().replace(/^["']|["']$/g, "").slice(0, 50) });
    }
    if (type === "tagline") {
      return NextResponse.json({ result: raw.trim().replace(/^["']|["']$/g, "").slice(0, 30) });
    }

    return NextResponse.json({ result: raw.trim() });
  } catch (err) {
    console.error("[story-profile]", err);
    return NextResponse.json({ error: "AI 생성에 실패했습니다." }, { status: 500 });
  }
}
