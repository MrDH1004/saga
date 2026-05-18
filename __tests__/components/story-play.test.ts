// story-play page 컴포넌트 로직 테스트
// Next.js "use client" 컴포넌트를 직접 렌더링하기 어렵기 때문에
// 컴포넌트 내 순수 로직 함수들을 추출하여 단위 테스트
import { describe, it, expect } from "vitest";

// ─────────────────────────────────────────────
// localStorage 키 생성 함수 (page.tsx에서 추출)
// ─────────────────────────────────────────────

function lsSetupKey(sid: string, bid?: string) {
  return bid ? `saga-play-setup-${sid}-b${bid}` : `saga-play-setup-${sid}`;
}
function lsStatusKey(sid: string, bid?: string) {
  return bid ? `saga-play-status-${sid}-b${bid}` : `saga-play-status-${sid}`;
}
function lsMsgKey(sid: string, cid: string, bid?: string) {
  return bid
    ? `saga-play-msg-${sid}-${cid}-b${bid}`
    : `saga-play-msg-${sid}-${cid}`;
}
function lsProgressKey(sid: string) {
  return `saga-play-progress-${sid}`;
}
function lsCustomStatsKey(sid: string, bid?: string) {
  return bid ? `saga-play-custom-${sid}-b${bid}` : `saga-play-custom-${sid}`;
}

// ─────────────────────────────────────────────
// 마크다운 파서 로직 (page.tsx에서 추출)
// ─────────────────────────────────────────────

// 실제 parseStoryMarkdown은 React.ReactNode[]를 반환하지만
// 여기서는 텍스트 처리 로직만 검증하기 위해 단순화된 버전 사용
function extractBoldText(text: string): string[] {
  const results: string[] = [];
  const pattern = /\*\*([^*]+)\*\*/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    results.push(match[1]);
  }
  return results;
}

function extractQuotedText(text: string): string[] {
  const results: string[] = [];
  const pattern = /"([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    results.push(match[1]);
  }
  return results;
}

function extractItalicText(text: string): string[] {
  const results: string[] = [];
  const pattern = /\*([^*]+)\*/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    results.push(match[1]);
  }
  return results;
}

// ─────────────────────────────────────────────
// 챕터 네비게이션 로직
// ─────────────────────────────────────────────

type ChapterSummary = {
  id: string;
  title: string;
  orderIndex: number;
  storyId: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

function getChapterNavigation(
  chapters: ChapterSummary[],
  currentChapterId: string
) {
  const idx = chapters.findIndex((c) => c.id === currentChapterId);
  if (idx === -1) return { hasPrev: false, hasNext: false, currentIndex: -1 };
  return {
    hasPrev: idx > 0,
    hasNext: idx < chapters.length - 1,
    currentIndex: idx,
  };
}

// ─────────────────────────────────────────────
// 커스텀 스탯 퍼센트 계산 로직
// ─────────────────────────────────────────────

function calcStatPercent(val: number, minVal: number, maxVal: number): number {
  if (maxVal <= minVal) return 0;
  return Math.round(((val - minVal) / (maxVal - minVal)) * 100);
}

// ─────────────────────────────────────────────
// 스탯 레벨 매칭 로직
// ─────────────────────────────────────────────

type StatLevel = { name: string; minVal: number; maxVal: number };

function findStatLevel(val: number, levels: StatLevel[]): StatLevel | undefined {
  return levels.find((l) => val >= l.minVal && val <= l.maxVal);
}

// ─────────────────────────────────────────────
// 선택지 처리 로직
// ─────────────────────────────────────────────

function isValidChoice(choice: string): boolean {
  return choice.trim().length > 0;
}

// ─────────────────────────────────────────────
// SSE 이벤트 파서 (handleSend에서 추출)
// ─────────────────────────────────────────────

type SSEEvent = {
  type: string;
  text?: string;
  storyContent?: string;
  rawStatus?: string;
  choices?: string[];
  customStats?: Record<string, number>;
  endingId?: string;
  mediaUrl?: string;
};

function parseSSELine(line: string): SSEEvent | null {
  if (!line.startsWith("data: ")) return null;
  try {
    return JSON.parse(line.slice(6)) as SSEEvent;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────
// 엔딩 모달 등급 색상 로직
// ─────────────────────────────────────────────

function getEndingGradeColor(grade: string): string {
  const GRADE_COLORS: Record<string, string> = {
    N: "text-gray-300 border-gray-500",
    R: "text-blue-300 border-blue-500",
    SR: "text-purple-300 border-purple-500",
    SSR: "text-yellow-300 border-yellow-500",
  };
  return GRADE_COLORS[grade] ?? "text-gray-300 border-gray-500";
}

// ─────────────────────────────────────────────
// 자동재생 로직
// ─────────────────────────────────────────────

function getAutoPlayAction(choices: string[]): string {
  if (choices.length > 0) return choices[0];
  return "이야기를 계속 진행한다.";
}

// ─────────────────────────────────────────────
// 테스트
// ─────────────────────────────────────────────

describe("StoryPlayPage — localStorage 키 생성", () => {
  it("branchId 없는 setup 키", () => {
    expect(lsSetupKey("story1")).toBe("saga-play-setup-story1");
  });

  it("branchId 있는 setup 키", () => {
    expect(lsSetupKey("story1", "branch1")).toBe("saga-play-setup-story1-bbranch1");
  });

  it("branchId 없는 status 키", () => {
    expect(lsStatusKey("story1")).toBe("saga-play-status-story1");
  });

  it("branchId 있는 status 키", () => {
    expect(lsStatusKey("story1", "b123")).toBe("saga-play-status-story1-bb123");
  });

  it("branchId 없는 메시지 키", () => {
    expect(lsMsgKey("story1", "chapter1")).toBe("saga-play-msg-story1-chapter1");
  });

  it("branchId 있는 메시지 키", () => {
    expect(lsMsgKey("story1", "chapter1", "branch1")).toBe("saga-play-msg-story1-chapter1-bbranch1");
  });

  it("progress 키는 storyId만 사용", () => {
    expect(lsProgressKey("story123")).toBe("saga-play-progress-story123");
  });

  it("커스텀 스탯 키 branchId 없음", () => {
    expect(lsCustomStatsKey("story1")).toBe("saga-play-custom-story1");
  });

  it("커스텀 스탯 키 branchId 있음", () => {
    expect(lsCustomStatsKey("story1", "br1")).toBe("saga-play-custom-story1-bbr1");
  });
});

describe("StoryPlayPage — 마크다운 파서", () => {
  it("**굵은 텍스트** 추출", () => {
    const result = extractBoldText("안녕 **홍길동** 이야기");
    expect(result).toEqual(["홍길동"]);
  });

  it("여러 굵은 텍스트 추출", () => {
    const result = extractBoldText("**첫번째** 그리고 **두번째**");
    expect(result).toEqual(["첫번째", "두번째"]);
  });

  it("굵은 텍스트 없으면 빈 배열", () => {
    const result = extractBoldText("일반 텍스트입니다");
    expect(result).toEqual([]);
  });

  it('따옴표 "대화" 추출', () => {
    const result = extractQuotedText('"안녕하세요" 라고 말했다.');
    expect(result).toEqual(["안녕하세요"]);
  });

  it("여러 대화 추출", () => {
    const result = extractQuotedText('"첫 번째" 그리고 "두 번째"');
    expect(result).toEqual(["첫 번째", "두 번째"]);
  });

  it("*이탤릭* 추출", () => {
    const result = extractItalicText("*이탤릭 텍스트*");
    expect(result).toEqual(["이탤릭 텍스트"]);
  });
});

describe("StoryPlayPage — 챕터 네비게이션", () => {
  const chapters: ChapterSummary[] = [
    { id: "c1", title: "1화", orderIndex: 1, storyId: "s1", isPublished: true, createdAt: "", updatedAt: "" },
    { id: "c2", title: "2화", orderIndex: 2, storyId: "s1", isPublished: true, createdAt: "", updatedAt: "" },
    { id: "c3", title: "3화", orderIndex: 3, storyId: "s1", isPublished: true, createdAt: "", updatedAt: "" },
  ];

  it("첫 번째 챕터 → hasPrev: false, hasNext: true", () => {
    const nav = getChapterNavigation(chapters, "c1");
    expect(nav.hasPrev).toBe(false);
    expect(nav.hasNext).toBe(true);
    expect(nav.currentIndex).toBe(0);
  });

  it("중간 챕터 → hasPrev: true, hasNext: true", () => {
    const nav = getChapterNavigation(chapters, "c2");
    expect(nav.hasPrev).toBe(true);
    expect(nav.hasNext).toBe(true);
    expect(nav.currentIndex).toBe(1);
  });

  it("마지막 챕터 → hasPrev: true, hasNext: false", () => {
    const nav = getChapterNavigation(chapters, "c3");
    expect(nav.hasPrev).toBe(true);
    expect(nav.hasNext).toBe(false);
  });

  it("존재하지 않는 챕터 → 모두 false", () => {
    const nav = getChapterNavigation(chapters, "nonexistent");
    expect(nav.hasPrev).toBe(false);
    expect(nav.hasNext).toBe(false);
    expect(nav.currentIndex).toBe(-1);
  });

  it("빈 챕터 목록", () => {
    const nav = getChapterNavigation([], "c1");
    expect(nav.hasPrev).toBe(false);
    expect(nav.hasNext).toBe(false);
  });
});

describe("StoryPlayPage — 커스텀 스탯 계산", () => {
  it("기본 퍼센트 계산", () => {
    expect(calcStatPercent(50, 0, 100)).toBe(50);
  });

  it("최솟값 → 0%", () => {
    expect(calcStatPercent(0, 0, 100)).toBe(0);
  });

  it("최댓값 → 100%", () => {
    expect(calcStatPercent(100, 0, 100)).toBe(100);
  });

  it("maxVal === minVal → 0% (나눗셈 방지)", () => {
    expect(calcStatPercent(50, 50, 50)).toBe(0);
  });

  it("음수 범위 지원", () => {
    expect(calcStatPercent(0, -100, 100)).toBe(50);
  });

  it("소수점 반올림", () => {
    expect(calcStatPercent(33, 0, 100)).toBe(33);
    expect(calcStatPercent(67, 0, 100)).toBe(67);
  });
});

describe("StoryPlayPage — 스탯 레벨 매칭", () => {
  const levels: StatLevel[] = [
    { name: "낮음", minVal: 0, maxVal: 30 },
    { name: "보통", minVal: 31, maxVal: 70 },
    { name: "높음", minVal: 71, maxVal: 100 },
  ];

  it("값이 레벨 범위 내 → 해당 레벨 반환", () => {
    expect(findStatLevel(50, levels)?.name).toBe("보통");
  });

  it("최솟값 경계 → 첫 번째 레벨", () => {
    expect(findStatLevel(0, levels)?.name).toBe("낮음");
  });

  it("최댓값 경계 → 마지막 레벨", () => {
    expect(findStatLevel(100, levels)?.name).toBe("높음");
  });

  it("레벨 사이 경계값", () => {
    expect(findStatLevel(30, levels)?.name).toBe("낮음");
    expect(findStatLevel(31, levels)?.name).toBe("보통");
    expect(findStatLevel(70, levels)?.name).toBe("보통");
    expect(findStatLevel(71, levels)?.name).toBe("높음");
  });

  it("범위 밖 값 → undefined", () => {
    expect(findStatLevel(150, levels)).toBeUndefined();
  });

  it("빈 레벨 목록 → undefined", () => {
    expect(findStatLevel(50, [])).toBeUndefined();
  });
});

describe("StoryPlayPage — 선택지 검증", () => {
  it("유효한 선택지", () => {
    expect(isValidChoice("앞으로 나아간다")).toBe(true);
  });

  it("빈 선택지 → false", () => {
    expect(isValidChoice("")).toBe(false);
  });

  it("공백만 있는 선택지 → false", () => {
    expect(isValidChoice("   ")).toBe(false);
  });
});

describe("StoryPlayPage — SSE 이벤트 파서", () => {
  it("유효한 data: 라인 파싱", () => {
    const result = parseSSELine('data: {"type":"chunk","text":"안녕"}');
    expect(result?.type).toBe("chunk");
    expect(result?.text).toBe("안녕");
  });

  it("done 이벤트 파싱", () => {
    const result = parseSSELine('data: {"type":"done","storyContent":"내용","choices":["선택1","선택2"]}');
    expect(result?.type).toBe("done");
    expect(result?.storyContent).toBe("내용");
    expect(result?.choices).toEqual(["선택1", "선택2"]);
  });

  it("data: 없는 라인 → null", () => {
    expect(parseSSELine("event: message")).toBeNull();
    expect(parseSSELine("")).toBeNull();
  });

  it("잘못된 JSON → null", () => {
    expect(parseSSELine("data: {invalid}")).toBeNull();
  });

  it("endingId 포함 done 이벤트", () => {
    const result = parseSSELine('data: {"type":"done","storyContent":"","choices":[],"endingId":"ending-123"}');
    expect(result?.endingId).toBe("ending-123");
  });

  it("customStats 포함 done 이벤트", () => {
    const result = parseSSELine('data: {"type":"done","customStats":{"stat1":75},"choices":[]}');
    expect(result?.customStats).toEqual({ stat1: 75 });
  });
});

describe("StoryPlayPage — 엔딩 등급 색상", () => {
  it("N 등급 → 회색", () => {
    expect(getEndingGradeColor("N")).toContain("gray");
  });

  it("R 등급 → 파란색", () => {
    expect(getEndingGradeColor("R")).toContain("blue");
  });

  it("SR 등급 → 보라색", () => {
    expect(getEndingGradeColor("SR")).toContain("purple");
  });

  it("SSR 등급 → 노란색", () => {
    expect(getEndingGradeColor("SSR")).toContain("yellow");
  });

  it("알 수 없는 등급 → 기본값(회색)", () => {
    expect(getEndingGradeColor("UNKNOWN")).toContain("gray");
  });
});

describe("StoryPlayPage — 자동재생", () => {
  it("선택지 있으면 첫 번째 선택지 반환", () => {
    expect(getAutoPlayAction(["앞으로 가기", "뒤로 가기"])).toBe("앞으로 가기");
  });

  it("선택지 없으면 기본 행동 반환", () => {
    expect(getAutoPlayAction([])).toBe("이야기를 계속 진행한다.");
  });
});
