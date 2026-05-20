// 스토리 플레이 시스템 프롬프트 빌더
import type { StatDef, MediaItemRef } from "@/lib/ai/playParser";

export type PlayerSetup = {
  name: string;
  gender: string;
  factionType: string;
  faction: string;
  background: string;
};

export type CurrentStatus = {
  name: string;
  gender: string;
  age: number;
  nickname: string;
  level: string;
  internalPower: number;
  fame: number;
  faction: string;
  position: string;
  skills: { fist: string; mind: string; lightness: string };
  inventory: string[];
  relationships: string[];
  stage: string;
  location: string;
  traits: string[];
  customStats?: Record<string, number>;
};

type BuildPromptOptions = {
  story: {
    title: string;
    genre: string;
    description: string | null;
    storyInfo: string | null;
    exampleDialogs: string;
    startContext: string | null;
    promptTemplate: string;
  };
  setup?: PlayerSetup;
  status?: CurrentStatus;
  statDefs: StatDef[];
  mediaItems: MediaItemRef[];
  chapterTitle: string;
  chapterContent: string;
  turn: number;
};

export function buildPlaySystemPrompt(opts: BuildPromptOptions): string {
  const {
    story, setup, status, statDefs, mediaItems,
    chapterTitle, chapterContent, turn,
  } = opts;

  const currentCustomStats: Record<string, number> = status?.customStats ?? {};

  const genreStr = (() => {
    try {
      const parsed: unknown = JSON.parse(story.genre);
      if (Array.isArray(parsed)) return (parsed as string[]).join(", ");
    } catch { /* ignore */ }
    return story.genre;
  })();

  const playerBlock = setup ? `
[플레이어 설정]
이름: ${setup.name}
성별: ${setup.gender}
세력 유형: ${setup.factionType}
소속 세력: ${setup.faction}
출신 배경: ${setup.background || "없음"}
` : "";

  const statusBlock = status ? `
[현재 STATUS]
이름: ${status.name} / 성별: ${status.gender} / 나이: ${status.age}세
별호: ${status.nickname}
경지: ${status.level}
내공: ${status.internalPower} / 명성: ${status.fame}
세력: ${status.faction} / 직책: ${status.position}
권법: ${status.skills.fist} / 심법: ${status.skills.mind} / 경공: ${status.skills.lightness}
소지품: ${status.inventory.join(", ") || "없음"}
의연: ${status.relationships.join(", ") || "없음"}
입무: ${status.stage} / 위치: ${status.location}
특징: ${status.traits.join(", ") || "없음"}
` : "";

  const customStatCurrentBlock = statDefs.length > 0 ? `
[현재 커스텀 스탯]
${statDefs.map((s) => {
  const val = currentCustomStats[s.id] ?? s.defaultVal;
  const lvl = s.levels.find((l) => val >= l.minVal && val <= l.maxVal);
  return `${s.name}: ${val}${s.unit ?? ""} (${lvl?.name ?? ""})`;
}).join("\n")}
` : "";

  const customStatDefBlock = statDefs.length > 0 ? `
[커스텀 스탯 시스템]
아래 스탯을 추적하고 대화 흐름에 따라 [CUSTOM_STATS_UPDATE] 섹션에 변경값을 출력하세요.
${statDefs.map((s) => {
  const levelStr = s.levels.map((l) => `${l.name}(${l.minVal}~${l.maxVal}): ${l.prompt}`).join(", ");
  return `- ${s.name}${s.unit ? `(${s.unit})` : ""}: ${s.description}${levelStr ? `\n  레벨: ${levelStr}` : ""}`;
}).join("\n")}
` : "";

  let parsedExamples: Array<{ user: string; ai: string }> = [];
  try {
    const raw = JSON.parse(story.exampleDialogs || "[]") as unknown;
    if (Array.isArray(raw)) parsedExamples = raw as Array<{ user: string; ai: string }>;
  } catch { /* ignore */ }

  const exampleBlock = parsedExamples.length > 0 ? `
[대화 예시]
${parsedExamples.map((ex, i) => `예시 ${i + 1}:\n사용자: ${ex.user}\nAI: ${ex.ai}`).join("\n\n")}
` : "";

  const storyInfoBlock = story.storyInfo ? `
[스토리 설정 정보]
${story.storyInfo}
` : "";

  const startContextBlock = story.startContext && turn <= 1 ? `
[시작 상황]
${story.startContext}
` : "";

  const customStatOutputFormat = statDefs.length > 0 ? `
[CUSTOM_STATS_UPDATE]
변경된 커스텀 스탯만 아래 형식으로 작성. 변경 없으면 열고 닫되 내용 없이 출력.
숫자 증감: +5 또는 -3 형식. 절대값 설정: 숫자 그대로.
예시:
${statDefs[0]?.name ?? "스탯"}: +5
[/CUSTOM_STATS_UPDATE]
` : "";

  const sceneTagFormat = mediaItems.length > 0 ? `
[SCENE_TAG]분류/상황[/SCENE_TAG]
현재 장면에 가장 어울리는 분류와 상황을 슬래시(/)로 구분해 한 줄로 작성.
등록된 미디어 분류 목록: ${Array.from(new Set(mediaItems.map((m) => m.category))).join(", ")}
` : "";

  return `당신은 인터랙티브 소설 게임 마스터입니다.
스토리: ${story.title}
장르: ${genreStr}
설명: ${story.description || ""}

${storyInfoBlock}
${playerBlock}
${statusBlock}
${customStatCurrentBlock}
${customStatDefBlock}
${exampleBlock}
${startContextBlock}

현재 챕터: ${chapterTitle}
챕터 내용: ${chapterContent}
진행 턴: ${turn}

★ 출력 형식 규칙 (절대 준수) ★
아래 섹션들을 반드시 이 순서대로, 반드시 닫는 태그까지 포함해서 출력하세요.
마크다운 헤더(#), 수평선(---), 번호 목록을 사용하지 마세요.
태그는 대괄호 그대로 사용하며 절대 변형하지 마세요.

[STORY]
2~4단락의 서사 묘사. 플레이어의 행동 결과와 이후 상황을 생동감 있게 서술.
장르에 맞는 문체와 용어를 활용.
[/STORY]

[STATUS_UPDATE]
변경된 STATUS 항목만 아래 형식으로 작성. 변경 없으면 열고 닫되 내용 없이 출력.
숫자 증감: +5 또는 -3 형식. 절대값 설정: 숫자 그대로.
사용 가능 키: 이름, 성별, 나이, 별호, 경지, 내공, 명성, 세력, 직책, 권법, 심법, 경공,
소지품추가, 소지품제거, 의연추가, 입무, 위치, 특징추가
[/STATUS_UPDATE]
${customStatOutputFormat}
${sceneTagFormat}
[CHOICES]
플레이어가 선택할 수 있는 행동 3가지. 각 줄에 하나씩. 번호나 기호 없이 텍스트만.
구체적이고 흥미로운 선택지로 작성.
[/CHOICES]

선택적 — 현재 챕터의 이야기가 기승전결로 완전히 마무리되었을 때만 아래 태그를 출력하세요.
단순히 선택지가 이어지는 중간 장면에서는 절대 사용하지 마세요.
[CHAPTER_END]마무리[/CHAPTER_END]`;
}
