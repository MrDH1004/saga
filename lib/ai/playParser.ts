// 스토리 플레이 AI 응답 파서 유틸리티
// play-stream route에서 사용하는 순수 함수 모음

// ─── 타입 ────────────────────────────────────────────────────────────────────

export type StatLevelDef = {
  name: string;
  minVal: number;
  maxVal: number;
  prompt: string;
};

export type StatDef = {
  id: string;
  name: string;
  unit: string | null;
  description: string;
  minVal: number;
  maxVal: number;
  defaultVal: number;
  levels: StatLevelDef[];
};

export type EndingCondition = {
  statDefId: string;
  operator: string;
  value: number;
  groupId: number;
};

export type EndingDef = {
  id: string;
  grade: string;
  name: string;
  prompt: string;
  epilogue: string | null;
  minTurn: number;
  startTurn: number;
  conditions: EndingCondition[];
};

export type MediaItemRef = {
  id: string;
  category: string;
  situation: string;
  imageUrl: string;
};

// ─── AI 응답 파서 ─────────────────────────────────────────────────────────────

export function parseAIResponseServer(raw: string): {
  storyContent: string;
  rawStatus: string;
  choices: string[];
  chapterEnd: boolean;
} {
  function extractSection(tag: string): string | null {
    const exactRe = new RegExp(`\\[${tag}\\]([\\s\\S]*?)\\[\\/${tag}\\]`);
    const exact = raw.match(exactRe);
    if (exact) return exact[1].trim();

    const headerRe = new RegExp(
      `(?:^|\\n)#+\\s*\\[${tag}\\][^\\n]*\\n([\\s\\S]*?)(?=\\n\\s*---\\s*(?:\\n|$)|\\n#+\\s*\\[|$)`
    );
    const header = raw.match(headerRe);
    if (header) return header[1].trim();
    return null;
  }

  const storySection  = extractSection("STORY");
  const statusSection = extractSection("STATUS_UPDATE");
  const choicesSection = extractSection("CHOICES");

  const storyContent = storySection ?? raw.trim();
  const rawStatus = statusSection
    ? `[STATUS_UPDATE]\n${statusSection}\n[/STATUS_UPDATE]`
    : "";

  const choices: string[] = [];
  if (choicesSection) {
    choicesSection.split("\n").forEach((line) => {
      const clean = line.replace(/^[-*\d.]\s*/, "").trim();
      if (clean) choices.push(clean);
    });
  }

  const chapterEnd = raw.includes("[CHAPTER_END]");

  return { storyContent, rawStatus, choices, chapterEnd };
}

// ─── 커스텀 스탯 업데이트 파서 ───────────────────────────────────────────────

export function parseCustomStatsUpdate(
  raw: string,
  currentStats: Record<string, number>,
  statDefs: StatDef[]
): Record<string, number> {
  const sectionRe = /\[CUSTOM_STATS_UPDATE\]([\s\S]*?)\[\/CUSTOM_STATS_UPDATE\]/;
  const match = raw.match(sectionRe);
  if (!match) return currentStats;

  const updated = { ...currentStats };
  const lines = match[1].split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [namePart, valuePart] = trimmed.split(":").map((s) => s.trim());
    if (!namePart || valuePart === undefined) continue;

    const def = statDefs.find((d) => d.name === namePart);
    if (!def) continue;

    const current = currentStats[def.id] ?? def.defaultVal;
    let newVal: number;

    if (valuePart.startsWith("+")) {
      newVal = current + parseInt(valuePart.slice(1), 10);
    } else if (valuePart.startsWith("-")) {
      newVal = current - parseInt(valuePart.slice(1), 10);
    } else {
      newVal = parseInt(valuePart, 10);
    }

    if (!isNaN(newVal)) {
      updated[def.id] = Math.max(def.minVal, Math.min(def.maxVal, newVal));
    }
  }

  return updated;
}

// ─── SCENE_TAG 파싱 + 미디어 매칭 ────────────────────────────────────────────

export function matchMediaFromScene(
  raw: string,
  mediaItems: MediaItemRef[]
): string | null {
  if (mediaItems.length === 0) return null;

  const match = raw.match(/\[SCENE_TAG\]([\s\S]*?)\[\/SCENE_TAG\]/);
  if (!match) return null;

  const tag = match[1].trim();
  const parts = tag.split("/").map((s) => s.trim());
  if (parts.length < 2) return null;

  const [tagCategory, tagSituation] = parts;

  const exact = mediaItems.find(
    (m) => m.category === tagCategory && m.situation === tagSituation
  );
  if (exact) return exact.imageUrl;

  const partial = mediaItems.find((m) => m.situation === tagSituation);
  if (partial) return partial.imageUrl;

  const catMatch = mediaItems.find((m) => m.category === tagCategory);
  if (catMatch) return catMatch.imageUrl;

  return null;
}

// ─── 엔딩 조건 체크 ──────────────────────────────────────────────────────────

export function checkEndingConditions(
  endings: EndingDef[],
  statValues: Record<string, number>,
  turnCount: number
): EndingDef | null {
  for (const ending of endings) {
    if (turnCount < ending.startTurn) continue;
    if (turnCount % 5 !== 0) continue;
    if (ending.conditions.length === 0) continue;

    // groupId=0: 전체 AND / groupId>0: 같은 groupId끼리 OR, 그룹 간 AND
    const groups = new Map<number, EndingCondition[]>();
    for (const cond of ending.conditions) {
      const arr = groups.get(cond.groupId) ?? [];
      arr.push(cond);
      groups.set(cond.groupId, arr);
    }

    let allGroupsMet = true;
    for (const groupConds of Array.from(groups.values())) {
      const groupMet = groupConds.some((cond) => {
        const val = statValues[cond.statDefId] ?? 0;
        switch (cond.operator) {
          case "gt":  return val > cond.value;
          case "gte": return val >= cond.value;
          case "lt":  return val < cond.value;
          case "lte": return val <= cond.value;
          case "eq":  return val === cond.value;
          case "ne":  return val !== cond.value;
          default:    return false;
        }
      });
      if (!groupMet) { allGroupsMet = false; break; }
    }

    if (allGroupsMet) return ending;
  }
  return null;
}
