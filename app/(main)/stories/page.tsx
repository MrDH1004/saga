"use client";

// 탐색/검색 페이지 — /stories
// 장르 · 상태 · 키워드 필터 + 정렬 + 페이지네이션
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { StoryCard, StoryCardProps } from "@/components/ui/StoryCard";
import { GENRE_CATEGORIES } from "@/lib/constants/genres";

// ─────────────────────────────────────────────
// 상수
// ─────────────────────────────────────────────
const PAGE_LIMIT = 20;

const STATUS_OPTIONS = [
  { label: "전체", value: "" },
  { label: "활성", value: "ACTIVE" },
  { label: "보관", value: "ARCHIVED" },
] as const;

const SORT_OPTIONS = [
  { label: "인기순", value: "popular" },
  { label: "최신순", value: "latest" },
] as const;

// ─────────────────────────────────────────────
// 타입
// ─────────────────────────────────────────────
type StoriesResponse = {
  stories: StoryCardProps[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

// ─────────────────────────────────────────────
// fetcher
// ─────────────────────────────────────────────
const fetcher = (url: string) => fetch(url).then((r) => r.json());

// ─────────────────────────────────────────────
// 스켈레톤 카드
// ─────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-bg2 rounded-xl overflow-hidden animate-pulse w-full aspect-[164/335]">
      <div className="w-full bg-bg3 h-[73%]" />
      <div className="p-3 flex flex-col gap-2">
        <div className="h-3 bg-bg3 rounded w-4/5" />
        <div className="h-2.5 bg-bg3 rounded w-1/2" />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 탐색 페이지
// ─────────────────────────────────────────────
export default function StoriesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL 파라미터에서 초기값 로드
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [inputValue, setInputValue] = useState(searchParams.get("q") ?? "");
  const [sort, setSort] = useState<"popular" | "latest">(
    (searchParams.get("sort") as "popular" | "latest") ?? "popular"
  );
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [genre, setGenre] = useState(searchParams.get("genre") ?? "");
  const [page, setPage] = useState(
    Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1)
  );
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // 검색 디바운스 ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── URL 동기화 ──
  const pushUrl = useCallback(
    (params: {
      q: string;
      sort: string;
      status: string;
      genre: string;
      page: number;
    }) => {
      const sp = new URLSearchParams();
      if (params.q) sp.set("q", params.q);
      if (params.sort && params.sort !== "popular") sp.set("sort", params.sort);
      if (params.status) sp.set("status", params.status);
      if (params.genre) sp.set("genre", params.genre);
      if (params.page > 1) sp.set("page", String(params.page));
      const qs = sp.toString();
      router.replace(`/stories${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [router]
  );

  // ── 필터 변경 시 page 리셋 후 URL 갱신 ──
  function handleSortChange(v: "popular" | "latest") {
    setSort(v);
    setPage(1);
    pushUrl({ q: query, sort: v, status, genre, page: 1 });
  }

  function handleStatusChange(v: string) {
    setStatus(v);
    setPage(1);
    pushUrl({ q: query, sort, status: v, genre, page: 1 });
  }

  function handleGenreChange(v: string) {
    const next = genre === v ? "" : v;
    setGenre(next);
    setPage(1);
    pushUrl({ q: query, sort, status, genre: next, page: 1 });
  }

  function handlePageChange(p: number) {
    setPage(p);
    pushUrl({ q: query, sort, status, genre, page: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── 검색 입력 디바운스 ──
  function handleInputChange(v: string) {
    setInputValue(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setQuery(v);
      setPage(1);
      pushUrl({ q: v, sort, status, genre, page: 1 });
    }, 400);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQuery(inputValue);
    setPage(1);
    pushUrl({ q: inputValue, sort, status, genre, page: 1 });
  }

  // ── SWR 데이터 페치 ──
  const apiParams = new URLSearchParams({
    sort,
    page: String(page),
    limit: String(PAGE_LIMIT),
    ...(query ? { q: query } : {}),
    ...(status ? { status } : {}),
    ...(genre ? { genre } : {}),
  });

  const { data, error, isLoading } = useSWR<StoriesResponse>(
    `/api/stories?${apiParams.toString()}`,
    fetcher,
    { keepPreviousData: true }
  );

  const stories = data?.stories ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;
  const total = data?.pagination?.total ?? 0;

  // ── 활성 필터 요약 텍스트 ──
  const activeFilterCount = [query, status, genre].filter(Boolean).length;

  return (
    <div className="min-h-screen">
      {/* ── 검색 + 필터 헤더 (sticky) ── */}
      <div className="sticky top-14 z-10 bg-bg border-b border-bg3">
        {/* 검색바 */}
        <div className="px-4 md:px-6 pt-4 pb-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-t2 pointer-events-none"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              value={inputValue}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="제목으로 검색..."
              className="w-full bg-bg2 border border-bg3 rounded-xl pl-9 pr-10 py-2.5 text-sm text-t1 placeholder-t2 focus:outline-none focus:border-red/60 focus:ring-1 focus:ring-red/30 transition-colors"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue("");
                  handleInputChange("");
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-t2 hover:text-t1 transition-colors"
                aria-label="검색어 초기화"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </form>
        </div>

        {/* 정렬 + 상태 필터 */}
        <div className="flex items-center gap-2 px-4 md:px-6 pb-3 overflow-x-auto scrollbar-hide">
          {/* 정렬 탭 */}
          <div className="flex items-center bg-bg2 rounded-lg p-0.5 shrink-0">
            {SORT_OPTIONS.map(({ label, value }) => (
              <button
                key={value}
                type="button"
                onClick={() => handleSortChange(value)}
                className={[
                  "px-3 py-1 rounded-md text-xs font-medium transition-colors",
                  sort === value
                    ? "bg-red text-white"
                    : "text-t2 hover:text-t1",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 구분선 */}
          <div className="w-px h-5 bg-bg3 shrink-0" />

          {/* 상태 필터 */}
          {STATUS_OPTIONS.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              onClick={() => handleStatusChange(value)}
              className={[
                "flex-shrink-0 text-xs px-3 py-1.5 rounded-full transition-colors",
                status === value
                  ? "bg-red/15 text-red font-medium border border-red/30"
                  : "bg-bg2 text-t2 hover:text-t1 border border-bg3",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 장르 필터 — 대분류 */}
        <div className="flex items-center gap-2 px-4 md:px-6 pb-3 overflow-x-auto scrollbar-hide">
          {/* 전체 버튼 */}
          <button
            type="button"
            onClick={() => handleGenreChange("")}
            className={[
              "flex-shrink-0 text-xs px-3 py-1.5 rounded-full transition-colors font-medium",
              genre === ""
                ? "bg-red text-white"
                : "bg-bg2 text-t2 hover:text-t1 border border-bg3",
            ].join(" ")}
          >
            전체
          </button>

          {GENRE_CATEGORIES.map((cat) => {
            // 이 카테고리의 소분류 중 하나가 활성화되어 있으면 활성
            const isCatActive = cat.sub.some((s) => s === genre);
            const isExpanded = expandedCategory === cat.label;

            return (
              <div key={cat.label} className="flex-shrink-0 relative">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedCategory(isExpanded ? null : cat.label)
                  }
                  className={[
                    "text-xs px-3 py-1.5 rounded-full transition-colors flex items-center gap-1",
                    isCatActive
                      ? "bg-red text-white font-medium"
                      : "bg-bg2 text-t2 hover:text-t1 border border-bg3",
                  ].join(" ")}
                >
                  {cat.label}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>

        {/* 소분류 드롭다운 — 확장된 카테고리의 소분류 표시 */}
        {expandedCategory && (
          <div className="px-4 md:px-6 pb-3">
            <div className="flex flex-wrap gap-2 bg-bg2 rounded-xl p-3 border border-bg3">
              {GENRE_CATEGORIES.find((c) => c.label === expandedCategory)?.sub.map(
                (sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => {
                      handleGenreChange(sub);
                      setExpandedCategory(null);
                    }}
                    className={[
                      "text-xs px-3 py-1.5 rounded-full transition-colors",
                      genre === sub
                        ? "bg-red text-white font-medium"
                        : "bg-bg3 text-t2 hover:text-t1",
                    ].join(" ")}
                  >
                    {sub}
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── 결과 영역 ── */}
      <div className="px-4 md:px-6 py-5">
        {/* 결과 카운트 + 활성 필터 표시 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {!isLoading && (
              <span className="text-sm text-t2">
                총{" "}
                <span className="text-t1 font-semibold">{total.toLocaleString()}</span>
                개
              </span>
            )}
            {/* 활성 필터 뱃지 */}
            {genre && (
              <span className="inline-flex items-center gap-1 text-xs bg-red/10 text-red px-2 py-0.5 rounded-full border border-red/20">
                {genre}
                <button
                  type="button"
                  onClick={() => handleGenreChange("")}
                  className="hover:text-red/60 transition-colors"
                  aria-label="장르 필터 해제"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </span>
            )}
            {status && (
              <span className="inline-flex items-center gap-1 text-xs bg-red/10 text-red px-2 py-0.5 rounded-full border border-red/20">
                {STATUS_OPTIONS.find((o) => o.value === status)?.label}
                <button
                  type="button"
                  onClick={() => handleStatusChange("")}
                  className="hover:text-red/60 transition-colors"
                  aria-label="상태 필터 해제"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </span>
            )}
          </div>

          {/* 전체 필터 초기화 */}
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setInputValue("");
                setStatus("");
                setGenre("");
                setSort("popular");
                setPage(1);
                router.replace("/stories", { scroll: false });
              }}
              className="text-xs text-t2 hover:text-t1 transition-colors flex items-center gap-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 1 0 .49-3.15" />
              </svg>
              필터 초기화
            </button>
          )}
        </div>

        {/* 에러 상태 */}
        {error && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-t2/40" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="text-t2 text-sm">데이터를 불러오지 못했습니다.</p>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="text-xs text-red hover:underline"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* 로딩 스켈레톤 */}
        {isLoading && !data && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: PAGE_LIMIT }, (_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* 결과 없음 */}
        {!isLoading && !error && stories.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-t2/30"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <div className="text-center">
              <p className="text-t1 font-medium mb-1">
                {query
                  ? `"${query}"에 대한 결과가 없습니다`
                  : "조건에 맞는 스토리가 없습니다"}
              </p>
              <p className="text-t2 text-sm">
                {activeFilterCount > 0
                  ? "필터를 변경하거나 초기화해보세요."
                  : "아직 공개된 스토리가 없습니다."}
              </p>
            </div>
          </div>
        )}

        {/* 스토리 그리드 */}
        {stories.length > 0 && (
          <div
            className={[
              "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4",
              isLoading ? "opacity-60 pointer-events-none" : "",
            ].join(" ")}
          >
            {stories.map((story) => (
              <StoryCard key={story.id} {...story} variant="grid" />
            ))}
          </div>
        )}

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1 mt-10">
            {/* 이전 */}
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-t2 hover:text-t1 hover:bg-bg2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label="이전 페이지"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            {/* 페이지 번호 */}
            {getPaginationRange(page, totalPages).map((p, i) =>
              p === "..." ? (
                <span key={`ellipsis-${i}`} className="w-8 h-8 flex items-center justify-center text-t2 text-sm">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePageChange(p as number)}
                  className={[
                    "w-8 h-8 flex items-center justify-center rounded-lg text-sm transition-colors",
                    page === p
                      ? "bg-red text-white font-semibold"
                      : "text-t2 hover:text-t1 hover:bg-bg2",
                  ].join(" ")}
                  aria-current={page === p ? "page" : undefined}
                >
                  {p}
                </button>
              )
            )}

            {/* 다음 */}
            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-t2 hover:text-t1 hover:bg-bg2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label="다음 페이지"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 페이지네이션 범위 생성 헬퍼
// 예: [1, 2, "...", 8, 9, 10] (현재 페이지 ±2)
// ─────────────────────────────────────────────
function getPaginationRange(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [];
  const delta = 2;
  const left = current - delta;
  const right = current + delta;

  pages.push(1);
  if (left > 2) pages.push("...");
  for (let i = Math.max(2, left); i <= Math.min(total - 1, right); i++) {
    pages.push(i);
  }
  if (right < total - 1) pages.push("...");
  pages.push(total);

  return pages;
}
