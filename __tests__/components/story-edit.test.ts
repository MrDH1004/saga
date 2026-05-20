// story-edit page 컴포넌트 로직 테스트
// Next.js 서버 컴포넌트를 직접 렌더링하기 어렵기 때문에
// 컴포넌트 내 순수 로직 함수들을 추출하여 단위 테스트
import { describe, it, expect } from "vitest";

// ─────────────────────────────────────────────
// 탭 정의 (page.tsx에서 추출)
// ─────────────────────────────────────────────
const TABS = [
  { id: "profile",   label: "프로필",      required: true },
  { id: "story",     label: "스토리 설정", required: false },
  { id: "start",     label: "시작 설정",   required: false },
  { id: "stats",     label: "스탯 설정",   required: false },
  { id: "endings",   label: "엔딩 설정",   required: false },
  { id: "media",     label: "미디어",      required: false },
  { id: "publish",   label: "공개 설정",   required: true },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ─────────────────────────────────────────────
// 탭 네비게이션 로직
// ─────────────────────────────────────────────

function goNext(activeTab: TabId): TabId {
  const tabOrder = TABS.map(t => t.id);
  const i = tabOrder.indexOf(activeTab);
  return i < tabOrder.length - 1 ? tabOrder[i + 1] : activeTab;
}

function goPrev(activeTab: TabId): TabId {
  const tabOrder = TABS.map(t => t.id);
  const i = tabOrder.indexOf(activeTab);
  return i > 0 ? tabOrder[i - 1] : activeTab;
}

// ─────────────────────────────────────────────
// 유효성 검사 로직 (handleSubmit에서 추출)
// ─────────────────────────────────────────────

type FormState = {
  title: string;
  genre: string[];
};

function validateForm(form: FormState): { valid: boolean; error?: string; errorTab?: string } {
  if (form.title.trim().length === 0) {
    return { valid: false, error: "제목을 입력해주세요.", errorTab: "profile" };
  }
  if (form.genre.length === 0) {
    return { valid: false, error: "장르를 최소 하나 선택해주세요.", errorTab: "story" };
  }
  return { valid: true };
}

// ─────────────────────────────────────────────
// 태그 관리 로직
// ─────────────────────────────────────────────

function addTag(tags: string[], input: string, max = 20): string[] {
  const t = input.trim().replace(/^#/, "");
  if (!t || tags.includes(t) || tags.length >= max) return tags;
  return [...tags, t];
}

function removeTag(tags: string[], target: string): string[] {
  return tags.filter((t) => t !== target);
}

function parseTags(value: string, existing: string[], _max?: number): { newTags: string[]; remaining: string } {
  if (value.includes(",")) {
    const parts = value.split(",");
    let current = [...existing];
    for (const part of parts) {
      current = addTag(current, part);
    }
    return { newTags: current, remaining: "" };
  }
  return { newTags: existing, remaining: value };
}

// ─────────────────────────────────────────────
// 전개 예시 관리 로직
// ─────────────────────────────────────────────

type ExampleDialog = { user: string; ai: string };

function addExample(dialogs: ExampleDialog[]): ExampleDialog[] {
  if (dialogs.length >= 3) return dialogs;
  return [...dialogs, { user: "", ai: "" }];
}

function updateExample(dialogs: ExampleDialog[], idx: number, key: "user" | "ai", val: string): ExampleDialog[] {
  return dialogs.map((ex, i) => i === idx ? { ...ex, [key]: val } : ex);
}

function removeExample(dialogs: ExampleDialog[], idx: number): ExampleDialog[] {
  return dialogs.filter((_, i) => i !== idx);
}

// ─────────────────────────────────────────────
// 테스트
// ─────────────────────────────────────────────

describe("StoryEditPage — 탭 네비게이션", () => {
  it("profile에서 goNext → story", () => {
    expect(goNext("profile")).toBe("story");
  });

  it("story에서 goNext → start", () => {
    expect(goNext("story")).toBe("start");
  });

  it("publish(마지막)에서 goNext → publish (변경 없음)", () => {
    expect(goNext("publish")).toBe("publish");
  });

  it("story에서 goPrev → profile", () => {
    expect(goPrev("story")).toBe("profile");
  });

  it("profile(첫 번째)에서 goPrev → profile (변경 없음)", () => {
    expect(goPrev("profile")).toBe("profile");
  });

  it("stats에서 goNext → endings", () => {
    expect(goNext("stats")).toBe("endings");
  });

  it("endings에서 goNext → media", () => {
    expect(goNext("endings")).toBe("media");
  });

  it("media에서 goNext → publish", () => {
    expect(goNext("media")).toBe("publish");
  });
});

describe("StoryEditPage — TABS 구조", () => {
  it("7개 탭이 정의되어 있어야 함", () => {
    expect(TABS).toHaveLength(7);
  });

  it("profile과 publish는 required: true", () => {
    const profileTab = TABS.find(t => t.id === "profile");
    const publishTab = TABS.find(t => t.id === "publish");
    expect(profileTab?.required).toBe(true);
    expect(publishTab?.required).toBe(true);
  });

  it("나머지 탭들은 required: false", () => {
    const nonRequired = TABS.filter(t => !t.required);
    expect(nonRequired.map(t => t.id)).toEqual(["story", "start", "stats", "endings", "media"]);
  });
});

describe("StoryEditPage — 폼 유효성 검사", () => {
  it("제목 없으면 invalid, profile 탭으로 이동", () => {
    const result = validateForm({ title: "", genre: ["판타지"] });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("제목");
    expect(result.errorTab).toBe("profile");
  });

  it("공백만 있는 제목 → invalid", () => {
    const result = validateForm({ title: "   ", genre: ["판타지"] });
    expect(result.valid).toBe(false);
    expect(result.errorTab).toBe("profile");
  });

  it("장르 없으면 invalid, story 탭으로 이동", () => {
    const result = validateForm({ title: "테스트 스토리", genre: [] });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("장르");
    expect(result.errorTab).toBe("story");
  });

  it("제목과 장르 모두 있으면 valid", () => {
    const result = validateForm({ title: "완성된 스토리", genre: ["판타지", "로맨스"] });
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });
});

describe("StoryEditPage — 태그 관리", () => {
  it("태그 추가", () => {
    const result = addTag(["기존태그"], "새태그");
    expect(result).toEqual(["기존태그", "새태그"]);
  });

  it("# 접두어 제거", () => {
    const result = addTag([], "#해시태그");
    expect(result).toEqual(["해시태그"]);
  });

  it("중복 태그 추가 무시", () => {
    const result = addTag(["이미있음"], "이미있음");
    expect(result).toEqual(["이미있음"]);
  });

  it("빈 문자열 태그 추가 무시", () => {
    const result = addTag(["기존"], "  ");
    expect(result).toEqual(["기존"]);
  });

  it("최대 개수(20) 초과 태그 추가 무시", () => {
    const maxTags = Array.from({ length: 20 }, (_, i) => `태그${i}`);
    const result = addTag(maxTags, "초과태그");
    expect(result).toHaveLength(20);
  });

  it("태그 삭제", () => {
    const result = removeTag(["태그1", "태그2", "태그3"], "태그2");
    expect(result).toEqual(["태그1", "태그3"]);
  });

  it("쉼표 구분 태그 파싱", () => {
    const { newTags, remaining } = parseTags("태그1,태그2,", [], 20);
    expect(newTags).toContain("태그1");
    expect(newTags).toContain("태그2");
    expect(remaining).toBe("");
  });

  it("쉼표 없는 입력은 기존 태그 유지, remaining 반환", () => {
    const { newTags, remaining } = parseTags("입력중", ["기존"], 20);
    expect(newTags).toEqual(["기존"]);
    expect(remaining).toBe("입력중");
  });
});

describe("StoryEditPage — 전개 예시 관리", () => {
  it("예시 추가 (최대 3개 미만일 때)", () => {
    const result = addExample([]);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ user: "", ai: "" });
  });

  it("예시 3개 이상이면 추가 안 됨", () => {
    const full = [
      { user: "u1", ai: "a1" },
      { user: "u2", ai: "a2" },
      { user: "u3", ai: "a3" },
    ];
    const result = addExample(full);
    expect(result).toHaveLength(3);
  });

  it("예시 user 필드 수정", () => {
    const dialogs = [{ user: "원본", ai: "ai응답" }];
    const result = updateExample(dialogs, 0, "user", "수정됨");
    expect(result[0].user).toBe("수정됨");
    expect(result[0].ai).toBe("ai응답"); // ai는 유지
  });

  it("예시 ai 필드 수정", () => {
    const dialogs = [{ user: "질문", ai: "원본응답" }];
    const result = updateExample(dialogs, 0, "ai", "새응답");
    expect(result[0].ai).toBe("새응답");
  });

  it("예시 삭제", () => {
    const dialogs = [
      { user: "u1", ai: "a1" },
      { user: "u2", ai: "a2" },
    ];
    const result = removeExample(dialogs, 0);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ user: "u2", ai: "a2" });
  });
});
