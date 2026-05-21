"use client";

// 스토리 생성 — WRTN 스타일 3탭 다단계 폼
// 프로필 탭 → 스토리 설정 탭 → 공개 설정 탭 → POST /api/stories
import { useState, useEffect, useRef, useCallback, KeyboardEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ImageGenModal from "@/components/ui/ImageGenModal";
import GenrePicker from "@/components/ui/GenrePicker";

// ─────────────────────────────────────────────
// 상수
// ─────────────────────────────────────────────
const TABS = [
  { id: "profile",  label: "프로필",      required: true },
  { id: "settings", label: "스토리 설정", required: true },
  { id: "start",    label: "시작 설정",   required: false },
  { id: "stats",    label: "스탯 설정",   required: false },
  { id: "endings",  label: "엔딩 설정",   required: false },
  { id: "media",    label: "미디어",      required: false },
  { id: "publish",  label: "공개 설정",   required: true },
] as const;

type TabId = (typeof TABS)[number]["id"];

const PROMPT_TEMPLATES = [
  { value: "basic",      label: "기본",       desc: "일반적인 소설 서술" },
  { value: "roleplay",   label: "롤플레이",   desc: "캐릭터 중심 대화형" },
  { value: "simulation", label: "시뮬레이션", desc: "세계관 중심 선택형" },
  { value: "custom",     label: "커스텀",     desc: "storyInfo 기반 자유 설정" },
] as const;

const STORY_STATUSES = [
  { value: "ONGOING",   label: "연재 중" },
  { value: "COMPLETED", label: "완결" },
  { value: "HIATUS",    label: "휴재" },
] as const;

const STORY_VISIBILITIES = [
  { value: "PUBLIC",   label: "공개",                     desc: "모든 사용자에게 공개됩니다" },
  { value: "UNLISTED", label: "링크 공개",                desc: "링크가 있는 사용자만 볼 수 있습니다" },
  { value: "PRIVATE",  label: "비공개",                   desc: "나만 볼 수 있습니다" },
] as const;

// localStorage 임시저장 키
const LS_DRAFT_KEY = "saga-story-draft";

// AutoGenType (Rules of Hooks: 컴포넌트 외부에 선언)
type AutoGenType = "title" | "description" | "storyInfo" | "exampleDialogs" | "prologue" | "startContext" | "playGuide";

// ─────────────────────────────────────────────
// 타입
// ─────────────────────────────────────────────
type FormState = {
  title: string;
  summary: string;
  description: string;
  genre: string[];
  tags: string[];
  status: string;
  visibility: string;
  coverImage: string;
  promptTemplate: string;
  storyInfo: string;
  exampleDialogs: { user: string; ai: string }[];
  prologue: string;
  startContext: string;
  playGuide: string;
};

const DEFAULT_FORM: FormState = {
  title: "",
  summary: "",
  description: "",
  genre: [],
  tags: [],
  status: "ONGOING",
  visibility: "PUBLIC",
  coverImage: "",
  promptTemplate: "basic",
  storyInfo: "",
  exampleDialogs: [],
  prologue: "",
  startContext: "",
  playGuide: "",
};

// ─────────────────────────────────────────────
// 보조 컴포넌트: 탭 헤더
// ─────────────────────────────────────────────
function TabBar({
  activeTab,
  onTabChange,
}: {
  activeTab: TabId;
  onTabChange: (t: TabId) => void;
}) {
  return (
    <div className="flex border-b border-bg3 overflow-x-auto scrollbar-hide">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onTabChange(tab.id)}
          className={[
            "flex-shrink-0 px-4 py-3 text-sm font-medium transition-colors relative",
            activeTab === tab.id
              ? "text-t1 border-b-2 border-red"
              : "text-t2 hover:text-t1",
          ].join(" ")}
        >
          {tab.label}
          {tab.required && (
            <span className="text-red ml-0.5 text-xs">*</span>
          )}
        </button>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 보조 컴포넌트: 태그 칩 입력
// ─────────────────────────────────────────────
function TagInput({
  tags,
  onTagsChange,
}: {
  tags: string[];
  onTagsChange: (tags: string[]) => void;
}) {
  const [input, setInput] = useState("");

  function addTag(raw: string) {
    const trimmed = raw.trim().replace(/^#/, "");
    if (!trimmed || tags.includes(trimmed) || tags.length >= 20) return;
    onTagsChange([...tags, trimmed]);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(input);
      setInput("");
    } else if (e.key === "Backspace" && input === "" && tags.length > 0) {
      onTagsChange(tags.slice(0, -1));
    }
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    if (val.includes(",")) {
      val.split(",").forEach((t) => addTag(t));
      setInput("");
    } else {
      setInput(val);
    }
  }

  function removeTag(t: string) {
    onTagsChange(tags.filter((x) => x !== t));
  }

  return (
    <div className="flex flex-wrap gap-1.5 bg-bg2 border border-bg3 focus-within:border-red/50 rounded-lg px-3 py-2 min-h-[44px] cursor-text transition-colors">
      {tags.map((t) => (
        <span
          key={t}
          className="flex items-center gap-1 bg-bg3 text-t1 text-xs px-2 py-1 rounded-md"
        >
          #{t}
          <button
            type="button"
            onClick={() => removeTag(t)}
            className="text-t2 hover:text-red transition-colors ml-0.5"
          >
            ×
          </button>
        </span>
      ))}
      {tags.length < 20 && (
        <input
          type="text"
          value={input}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? "태그 입력 후 Enter 또는 쉼표 (최대 20개)" : ""}
          className="flex-1 min-w-[120px] bg-transparent text-sm text-t1 placeholder:text-t2 outline-none"
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 메인 페이지
// ─────────────────────────────────────────────
export default function StoryNewPage() {
  const { status } = useSession();
  const router = useRouter();

  // hooks는 conditional return 이전에 모두 선언 (Rules of Hooks)
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [form, setForm] = useState<FormState>(() => {
    try {
      const saved = typeof window !== "undefined" ? localStorage.getItem(LS_DRAFT_KEY) : null;
      if (saved) return { ...DEFAULT_FORM, ...(JSON.parse(saved) as Partial<FormState>) };
    } catch { /* ignore */ }
    return { ...DEFAULT_FORM };
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imageGenOpen, setImageGenOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState<AutoGenType | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── AI 개별 필드 자동 생성 (conditional return 이전 선언 — Rules of Hooks) ──
  const handleAutoGenerate = useCallback(async (type: AutoGenType) => {
    setAiGenerating(type);
    try {
      const res = await fetch("/api/ai/story-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: form.title,
          description: form.description || form.summary,
          genre: form.genre,
          storyInfo: form.storyInfo,
        }),
      });
      if (!res.ok) return;
      const data = await res.json() as { result: unknown };
      if (type === "exampleDialogs") {
        const dialogs = data.result as Array<{ user: string; ai: string }>;
        if (Array.isArray(dialogs)) {
          setForm((prev) => ({ ...prev, exampleDialogs: dialogs.slice(0, 3) }));
        }
      } else {
        setForm((prev) => ({ ...prev, [type]: (data.result as string) ?? "" }));
      }
    } finally {
      setAiGenerating(null);
    }
  }, [form.title, form.description, form.summary, form.genre, form.storyInfo]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") return null;

  // ── 폼 업데이트 헬퍼 ──
  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ── 임시저장 (localStorage) ──
  function saveDraft() {
    try {
      localStorage.setItem(LS_DRAFT_KEY, JSON.stringify(form));
      setDraftSaved(true);
      setTimeout(() => setDraftSaved(false), 2000);
    } catch { /* ignore */ }
  }

  // ── AI 랜덤 생성 (제목) ──
  async function handleRandomGenerate() {
    if (aiLoading) return;
    setAiLoading(true);
    try {
      const genre = form.genre.length > 0 ? form.genre.join(", ") : "판타지";
      const res = await fetch("/api/ai/story-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "title", genre }),
      });
      if (res.ok) {
        const data = await res.json() as { result: string };
        if (data.result) setField("title", data.result);
      }
    } catch { /* ignore */ }
    setAiLoading(false);
  }


  // ── 장르 토글 ──
  function toggleGenre(g: string) {
    setField(
      "genre",
      form.genre.includes(g)
        ? form.genre.filter((x) => x !== g)
        : [...form.genre, g]
    );
  }

  // ── 전개 예시 관리 ──
  function addExample() {
    if (form.exampleDialogs.length >= 3) return;
    setField("exampleDialogs", [...form.exampleDialogs, { user: "", ai: "" }]);
  }
  function updateExample(idx: number, key: "user" | "ai", val: string) {
    setField("exampleDialogs", form.exampleDialogs.map((ex, i) => i === idx ? { ...ex, [key]: val } : ex));
  }
  function removeExample(idx: number) {
    setField("exampleDialogs", form.exampleDialogs.filter((_, i) => i !== idx));
  }

  // ── 탭 이동 ──
  const tabOrder: TabId[] = ["profile", "settings", "start", "stats", "endings", "media", "publish"];
  function goNext() {
    const idx = tabOrder.indexOf(activeTab);
    if (idx < tabOrder.length - 1) setActiveTab(tabOrder[idx + 1]);
  }
  function goPrev() {
    const idx = tabOrder.indexOf(activeTab);
    if (idx > 0) setActiveTab(tabOrder[idx - 1]);
  }

  // ── 탭 유효성 검사 ──
  function validateCurrent(): string | null {
    if (activeTab === "profile") {
      if (form.title.trim().length < 1) return "제목을 입력해주세요.";
      if (form.summary.trim().length < 1) return "한 줄 소개를 입력해주세요.";
    }
    if (activeTab === "settings") {
      if (form.genre.length === 0) return "장르를 최소 하나 선택해주세요.";
    }
    return null;
  }

  // ── 다음 탭 ──
  function handleNext() {
    const err = validateCurrent();
    if (err) { setErrorMsg(err); return; }
    setErrorMsg(null);
    // 탭 이동 시 자동 임시저장
    try { localStorage.setItem(LS_DRAFT_KEY, JSON.stringify(form)); } catch { /* ignore */ }
    goNext();
  }

  // ── 최종 저장 ──
  async function handleSubmit() {
    if (form.title.trim().length === 0) { setErrorMsg("제목을 입력해주세요."); setActiveTab("profile"); return; }
    if (form.genre.length === 0) { setErrorMsg("장르를 최소 하나 선택해주세요."); setActiveTab("settings"); return; }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim() || form.summary.trim() || undefined,
          genre: form.genre,
          tags: form.tags,
          status: form.status,
          visibility: form.visibility,
          coverImage: form.coverImage.trim() || undefined,
          // Phase 1
          promptTemplate: form.promptTemplate || undefined,
          storyInfo: form.storyInfo.trim() || undefined,
          exampleDialogs: form.exampleDialogs.length > 0 ? form.exampleDialogs : undefined,
          prologue: form.prologue.trim() || undefined,
          startContext: form.startContext.trim() || undefined,
          playGuide: form.playGuide.trim() || undefined,
          // Phase 4 — summary를 tagline으로 매핑
          tagline: form.summary.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "요청 실패" }));
        setErrorMsg(body.error ?? "스토리 생성에 실패했습니다.");
        return;
      }
      // 임시저장 데이터 삭제
      try { localStorage.removeItem(LS_DRAFT_KEY); } catch { /* ignore */ }
      router.push("/my");
    } catch {
      setErrorMsg("네트워크 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  const isLastTab = activeTab === "publish";
  const isFirstTab = activeTab === "profile";
  const isIdRequiredTab = activeTab === "stats" || activeTab === "endings" || activeTab === "media";

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      {/* ── 헤더 ── */}
      <header className="h-14 bg-bg2 border-b border-bg3 flex items-center px-4 gap-3 shrink-0 sticky top-0 z-10">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-8 h-8 flex items-center justify-center text-t2 hover:text-t1 transition-colors rounded-lg hover:bg-bg3"
          aria-label="뒤로"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="text-base font-bold text-t1 flex-1">스토리 만들기</h1>
        <button
          type="button"
          onClick={saveDraft}
          className="text-xs text-t2 hover:text-t1 transition-colors px-3 py-1.5 rounded-lg border border-bg3 hover:border-t2/50"
        >
          {draftSaved ? "✓ 저장됨" : "임시저장"}
        </button>
      </header>

      {/* ── 탭 바 ── */}
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ── 에러 ── */}
      {errorMsg && (
        <div className="mx-4 mt-4 px-4 py-3 bg-red/10 border border-red/30 rounded-lg text-red text-sm">
          {errorMsg}
        </div>
      )}

      {/* ── 탭 콘텐츠 ── */}
      <div className="flex-1 overflow-y-auto pb-24">

        {/* ===== 프로필 탭 ===== */}
        {activeTab === "profile" && (
          <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
            {/* AI 랜덤 생성 배너 */}
            <div className="flex items-center justify-between bg-bg2 border border-bg3 rounded-xl px-4 py-3">
              <p className="text-xs text-t2">프로필을 AI로 자동 생성해 보세요</p>
              <button
                type="button"
                onClick={handleRandomGenerate}
                disabled={aiLoading}
                className="text-xs text-red hover:text-red/80 font-medium transition-colors disabled:opacity-50"
              >
                {aiLoading ? "생성 중..." : "✨ 랜덤 생성"}
              </button>
            </div>

            {/* 커버 이미지 */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-t1">
                커버 이미지 <span className="text-red">*</span>
              </label>
              <div className="flex gap-4 items-start">
                {/* 미리보기 */}
                <div className="shrink-0 w-24 h-36 rounded-xl bg-bg3 border border-bg3 overflow-hidden flex items-center justify-center">
                  {form.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.coverImage} alt="커버" className="w-full h-full object-cover" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-t2" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <polyline points="21 15 16 10 5 21"/>
                    </svg>
                  )}
                </div>
                {/* 버튼 + URL 입력 */}
                <div className="flex-1 flex flex-col gap-2">
                  <p className="text-xs text-t2 leading-relaxed">
                    이미지를 업로드하거나 URL을 입력하세요.<br/>
                    권장 비율: 2:3 (예: 600×900px)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 border border-bg3 hover:border-t2/50 text-t2 hover:text-t1 rounded-lg transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      업로드
                    </button>
                    {form.coverImage && (
                      <button
                        type="button"
                        onClick={() => setField("coverImage", "")}
                        className="text-xs px-3 py-1.5 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors"
                      >
                        삭제
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setImageGenOpen(true)}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      AI 생성
                    </button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const url = URL.createObjectURL(file);
                        setField("coverImage", url);
                      }
                    }}
                  />
                  <input
                    type="url"
                    value={form.coverImage}
                    onChange={(e) => setField("coverImage", e.target.value)}
                    placeholder="또는 이미지 URL 직접 입력"
                    className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-3 py-2 text-xs text-t1 placeholder:text-t2 outline-none transition-colors"
                  />
                </div>
              </div>
              <p className="text-xs text-t2 flex items-center gap-1.5 mt-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span><strong className="text-t1">스토리 설정</strong> 탭에서 세계관·장르를 먼저 입력하면 AI 커버 이미지 품질이 높아집니다.</span>
              </p>
            </div>

            {/* 제목 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="title" className="text-sm font-medium text-t1">
                  제목 <span className="text-red">*</span>
                </label>
                <button type="button" onClick={() => handleAutoGenerate("title")}
                  disabled={aiGenerating !== null || aiLoading}
                  className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  {aiGenerating === "title" ? "생성 중..." : "자동 생성"}
                </button>
              </div>
              <input
                id="title"
                type="text"
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                maxLength={50}
                placeholder="2~50자 이내로 입력해 주세요"
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none transition-colors"
              />
              <p className="text-xs text-t2 text-right">{form.title.length} / 50</p>
            </div>

            {/* 한 줄 소개 */}
            <div className="flex flex-col gap-2">
              <label htmlFor="summary" className="text-sm font-medium text-t1">
                한 줄 소개 <span className="text-red">*</span>
              </label>
              <textarea
                id="summary"
                value={form.summary}
                onChange={(e) => setField("summary", e.target.value)}
                maxLength={100}
                rows={2}
                placeholder="어떤 스토리인지 간단히 소개해 주세요"
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors"
              />
              <p className="text-xs text-t2 text-right">{form.summary.length} / 100</p>
            </div>
          </div>
        )}

        {/* ===== 스토리 설정 탭 ===== */}
        {activeTab === "settings" && (
          <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
            {/* 장르 */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-t1">
                장르 <span className="text-red">*</span>
                <span className="ml-1 text-xs text-t2 font-normal">최대 5개</span>
              </span>
              <GenrePicker
                selected={form.genre}
                onChange={(genres) => setField("genre", genres)}
              />
            </div>

            {/* 태그 */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-t1">태그</label>
              <TagInput tags={form.tags} onTagsChange={(t) => setField("tags", t)} />
              <p className="text-xs text-t2">{form.tags.length} / 20개</p>
            </div>

            {/* 연재 상태 */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-t1">연재 상태</span>
              <div className="flex gap-2">
                {STORY_STATUSES.map(({ value, label }) => (
                  <button key={value} type="button" onClick={() => setField("status", value)}
                    className={["flex-1 py-2 text-sm rounded-lg border transition-colors",
                      form.status === value ? "bg-red/20 border-red/50 text-red font-medium" : "bg-bg2 border-bg3 text-t2 hover:border-t2/50 hover:text-t1"].join(" ")}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* 상세 설명 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="description" className="text-sm font-medium text-t1">상세 설명</label>
                <button type="button" onClick={() => handleAutoGenerate("description")}
                  disabled={aiGenerating !== null}
                  className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  {aiGenerating === "description" ? "생성 중..." : "자동 생성"}
                </button>
              </div>
              <textarea id="description" value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                maxLength={500} rows={4}
                placeholder="스토리의 배경, 세계관, 주요 등장인물 등을 설명해 주세요 (최대 500자)"
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
              <p className="text-xs text-t2 text-right">{form.description.length} / 500</p>
            </div>

            {/* 프롬프트 템플릿 */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-t1">프롬프트 템플릿</span>
              <div className="grid grid-cols-2 gap-2">
                {PROMPT_TEMPLATES.map(({ value, label, desc }) => (
                  <button key={value} type="button" onClick={() => setField("promptTemplate", value)}
                    className={["p-3 rounded-xl border text-left transition-colors",
                      form.promptTemplate === value ? "bg-red/5 border-red/40" : "bg-bg2 border-bg3 hover:border-t2/30"].join(" ")}>
                    <p className="text-sm font-medium text-t1">{label}</p>
                    <p className="text-xs text-t2 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 세계관/등장인물 정보 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-t1">세계관/등장인물 정보</label>
                <button type="button" onClick={() => handleAutoGenerate("storyInfo")}
                  disabled={aiGenerating !== null}
                  className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  {aiGenerating === "storyInfo" ? "생성 중..." : "자동 생성"}
                </button>
              </div>
              <textarea value={form.storyInfo} onChange={(e) => setField("storyInfo", e.target.value)}
                maxLength={4000} rows={8}
                placeholder="AI가 스토리를 생성할 때 참고할 세계관, 등장인물, 규칙 등을 자세히 기술해주세요. (최대 4000자)"
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
              <p className="text-xs text-t2 text-right">{form.storyInfo.length} / 4000</p>
            </div>

            {/* 전개 예시 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-t1">전개 예시 ({form.exampleDialogs.length}/3)</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handleAutoGenerate("exampleDialogs")}
                    disabled={aiGenerating !== null}
                    className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                    {aiGenerating === "exampleDialogs" ? "생성 중..." : "자동 생성"}
                  </button>
                  {form.exampleDialogs.length < 3 && (
                    <button type="button" onClick={addExample}
                      className="text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors">
                      + 예시 추가
                    </button>
                  )}
                </div>
              </div>
              {form.exampleDialogs.map((ex, idx) => (
                <div key={idx} className="bg-bg2 border border-bg3 rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-t2">예시 {idx + 1}</p>
                    <button type="button" onClick={() => removeExample(idx)} className="text-xs text-red/60 hover:text-red">삭제</button>
                  </div>
                  <div>
                    <label className="text-xs text-t2 mb-1 block">유저 입력</label>
                    <textarea value={ex.user} onChange={(e) => updateExample(idx, "user", e.target.value)}
                      maxLength={500} rows={2} placeholder="유저가 입력할 내용"
                      className="w-full bg-bg border border-bg3 focus:border-red/50 rounded-lg px-3 py-2 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-xs text-t2 mb-1 block">AI 출력</label>
                    <textarea value={ex.ai} onChange={(e) => updateExample(idx, "ai", e.target.value)}
                      maxLength={500} rows={3} placeholder="AI가 응답할 내용"
                      className="w-full bg-bg border border-bg3 focus:border-red/50 rounded-lg px-3 py-2 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== 시작 설정 탭 ===== */}
        {activeTab === "start" && (
          <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
            {/* 프롤로그 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-t1">플레이 오프닝 (프롤로그)</label>
                <button type="button" onClick={() => handleAutoGenerate("prologue")}
                  disabled={aiGenerating !== null}
                  className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  {aiGenerating === "prologue" ? "생성 중..." : "자동 생성"}
                </button>
              </div>
              <p className="text-xs text-t2">플레이 시작 시 가장 먼저 표시될 텍스트입니다. 분위기를 잡아주는 도입부를 작성하세요.</p>
              <textarea value={form.prologue} onChange={(e) => setField("prologue", e.target.value)}
                maxLength={1000} rows={6}
                placeholder="어둠이 내려앉은 왕도의 골목, 당신은 낯선 봉투 하나를 발견했다..."
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
              <p className="text-xs text-t2 text-right">{form.prologue.length} / 1000</p>
            </div>

            {/* AI 시작 상황 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-t1">AI 시작 상황 <span className="text-t2 font-normal">(내부용)</span></label>
                <button type="button" onClick={() => handleAutoGenerate("startContext")}
                  disabled={aiGenerating !== null}
                  className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  {aiGenerating === "startContext" ? "생성 중..." : "자동 생성"}
                </button>
              </div>
              <p className="text-xs text-t2">AI에게 전달할 시작 상황 설명입니다. 유저에게는 표시되지 않습니다.</p>
              <textarea value={form.startContext} onChange={(e) => setField("startContext", e.target.value)}
                maxLength={1000} rows={5}
                placeholder="플레이어는 신참 기사로, 왕궁 경비 임무를 맡은 첫날이다..."
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
              <p className="text-xs text-t2 text-right">{form.startContext.length} / 1000</p>
            </div>

            {/* 플레이 가이드 */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-t1">플레이 가이드 <span className="text-t2 font-normal">(유저용)</span></label>
                <button type="button" onClick={() => handleAutoGenerate("playGuide")}
                  disabled={aiGenerating !== null}
                  className="flex items-center gap-1 text-xs px-3 py-1 border border-bg3 hover:border-red/40 text-t2 hover:text-red rounded-lg transition-colors disabled:opacity-40">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  {aiGenerating === "playGuide" ? "생성 중..." : "자동 생성"}
                </button>
              </div>
              <p className="text-xs text-t2">플레이 화면 상단에 접이식으로 표시될 가이드입니다. AI에게는 전달되지 않습니다.</p>
              <textarea value={form.playGuide} onChange={(e) => setField("playGuide", e.target.value)}
                maxLength={500} rows={4}
                placeholder="이 스토리는 선택지를 통해 진행됩니다. 원하는 행동을 자유롭게 입력하세요."
                className="bg-bg2 border border-bg3 focus:border-red/50 rounded-lg px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none resize-none transition-colors" />
              <p className="text-xs text-t2 text-right">{form.playGuide.length} / 500</p>
            </div>
          </div>
        )}

        {/* ===== 스탯·엔딩·미디어 (저장 후 설정) ===== */}
        {isIdRequiredTab && (
          <div className="max-w-xl mx-auto px-4 py-6 flex flex-col items-center gap-4 text-center">
            <div className="w-16 h-16 rounded-full bg-bg2 border border-bg3 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                className="text-t2" aria-hidden="true">
                <path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8H2"/>
                <path d="M18 8a4 4 0 0 1 0 8H4a4 4 0 0 1 0-8"/>
              </svg>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-t1">스토리 저장 후 설정 가능</p>
              <p className="text-xs text-t2 leading-relaxed">
                {activeTab === "stats" && "커스텀 스탯은 스토리가 생성된 이후에 추가할 수 있습니다."}
                {activeTab === "endings" && "엔딩 조건은 스토리가 생성된 이후에 추가할 수 있습니다."}
                {activeTab === "media" && "미디어 이미지는 스토리가 생성된 이후에 업로드할 수 있습니다."}
              </p>
              <p className="text-xs text-t2 mt-1">공개 설정 탭에서 저장 완료 후 편집 페이지에서 설정하세요.</p>
            </div>
          </div>
        )}

        {/* ===== 공개 설정 탭 ===== */}
        {activeTab === "publish" && (
          <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
            {/* 공개 범위 */}
            <div className="flex flex-col gap-3">
              <span className="text-sm font-medium text-t1">
                공개 범위 <span className="text-red">*</span>
              </span>
              {STORY_VISIBILITIES.map(({ value, label, desc }) => (
                <label
                  key={value}
                  className={[
                    "flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors",
                    form.visibility === value
                      ? "bg-red/5 border-red/40"
                      : "bg-bg2 border-bg3 hover:border-t2/30",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value={value}
                    checked={form.visibility === value}
                    onChange={() => setField("visibility", value)}
                    className="accent-red mt-0.5"
                  />
                  <div>
                    <p className="text-sm font-medium text-t1">{label}</p>
                    <p className="text-xs text-t2 mt-0.5">{desc}</p>
                  </div>
                </label>
              ))}
            </div>

            {/* 요약 확인 */}
            <div className="bg-bg2 border border-bg3 rounded-xl p-4 flex flex-col gap-3">
              <p className="text-xs font-semibold text-t1">최종 확인</p>
              <div className="flex gap-3">
                {form.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.coverImage} alt="커버" className="w-12 h-18 object-cover rounded-lg shrink-0" style={{height: "72px"}} />
                )}
                <div className="flex flex-col gap-1 text-xs text-t2">
                  <p className="text-t1 font-medium text-sm">{form.title || "(제목 없음)"}</p>
                  <p className="line-clamp-2">{form.summary || "(소개 없음)"}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {form.genre.map((g) => (
                      <span key={g} className="bg-bg3 text-t2 px-2 py-0.5 rounded-full text-xs">{g}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 주의사항 */}
            <div className="flex gap-2 bg-bg2 border border-bg3 rounded-xl px-4 py-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-t2 shrink-0 mt-0.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <p className="text-xs text-t2 leading-relaxed">
                폭력, 혐오, 성적묘사 등의 표현 및 이미지는 규정에 따라 영구적으로 제재될 수 있어요
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── 하단 고정 버튼바 ── */}
      <div className="fixed bottom-0 left-0 right-0 bg-bg border-t border-bg3 px-4 py-3 flex items-center gap-3 z-10">
        {!isFirstTab && (
          <button
            type="button"
            onClick={goPrev}
            className="px-5 py-2.5 border border-bg3 hover:border-t2/50 text-t2 hover:text-t1 text-sm rounded-lg transition-colors"
          >
            이전
          </button>
        )}
        {isLastTab ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 bg-red hover:bg-red/80 disabled:bg-red/40 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
          >
            {submitting ? "저장 중..." : "스토리 등록"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 bg-red hover:bg-red/80 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
          >
            다음
          </button>
        )}
      </div>

      {/* AI 이미지 생성 모달 */}
      <ImageGenModal
        open={imageGenOpen}
        onClose={() => setImageGenOpen(false)}
        defaultPrompt={
          form.title
            ? `${form.title} 스토리 커버 이미지, book cover, cinematic, detailed`
            : "story book cover, cinematic, detailed, fantasy"
        }
        onGenerated={(url) => {
          setField("coverImage", url);
          setImageGenOpen(false);
        }}
      />
    </div>
  );
}
