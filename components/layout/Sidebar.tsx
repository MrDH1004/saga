"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import useSWR, { mutate } from "swr";

// ─────────────────────────────────────────────
// 응답 타입
// ─────────────────────────────────────────────

type ChatSessionItem = {
  id: string;
  characterId: string;
  title: string | null;
  character: {
    id: string;
    name: string;
    avatar: string | null;
  };
  lastMessage: {
    content: string;
    createdAt: string;
  } | null;
  updatedAt: string;
};

type PlaySessionItem = {
  id: string;
  storyId: string;
  chapterId: string;
  branchId: string | null;
  turnCount: number;
  lastMessage: string | null;
  updatedAt: string;
  story: {
    id: string;
    title: string;
    coverImage: string | null;
  };
};

type RecentItem =
  | { type: "chat"; data: ChatSessionItem; updatedAt: string }
  | { type: "play"; data: PlaySessionItem; updatedAt: string };

// ─────────────────────────────────────────────
// SWR fetcher
// ─────────────────────────────────────────────
async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("fetch error");
  return res.json() as Promise<T>;
}

/** 경과 시간 표시 */
function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

// ─────────────────────────────────────────────
// 서브 컴포넌트
// ─────────────────────────────────────────────

function AvatarPlaceholder({ name }: { name: string }) {
  return (
    <div className="w-10 h-10 rounded-full bg-bg3 text-t2 flex items-center justify-center text-sm font-bold shrink-0 select-none">
      {name[0]?.toUpperCase() ?? "?"}
    </div>
  );
}

function BookIcon() {
  return (
    <div className="w-10 h-10 rounded-lg bg-bg3 flex items-center justify-center shrink-0">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
        strokeLinejoin="round" className="text-t2" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    </div>
  );
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  );
}

// ─────────────────────────────────────────────
// 삭제 가능한 에피소드 아이템
// ─────────────────────────────────────────────

function EpisodeItem({
  item,
  onItemClick,
  onDeleted,
}: {
  item: RecentItem;
  onItemClick?: () => void;
  onDeleted: (type: "chat" | "play", id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirming) { setConfirming(true); return; }
    setDeleting(true);
    try {
      const url = item.type === "chat"
        ? `/api/chat/sessions/${item.data.id}`
        : `/api/play-sessions/${item.data.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (res.ok) onDeleted(item.type, item.data.id);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  function handleCancel(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setConfirming(false);
  }

  const href = item.type === "chat"
    ? `/chat/${item.data.id}`
    : `/story/${(item.data as PlaySessionItem).storyId}/play?chapter=${(item.data as PlaySessionItem).chapterId}&session=${item.data.id}`;

  const label = item.type === "chat"
    ? ((item.data as ChatSessionItem).title ?? (item.data as ChatSessionItem).character.name)
    : (item.data as PlaySessionItem).story.title;

  const sub = item.type === "chat"
    ? ((item.data as ChatSessionItem).lastMessage?.content ?? "")
    : `${(item.data as PlaySessionItem).turnCount}턴 진행 중`;

  return (
    <li className="group relative">
      <Link
        href={href}
        onClick={onItemClick}
        className="flex items-start gap-3 px-4 py-3 hover:bg-bg3 transition-colors pr-10"
      >
        {/* 아이콘 */}
        {item.type === "chat" ? (
          (item.data as ChatSessionItem).character.avatar ? (
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 relative">
              <Image
                src={(item.data as ChatSessionItem).character.avatar!}
                alt={(item.data as ChatSessionItem).character.name}
                fill className="object-cover" sizes="40px"
              />
            </div>
          ) : (
            <AvatarPlaceholder name={(item.data as ChatSessionItem).character.name} />
          )
        ) : (
          <BookIcon />
        )}

        {/* 텍스트 */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-t1 truncate font-medium">{label}</p>
          {sub && <p className="text-xs text-t2 truncate mt-0.5">{sub}</p>}
          <p className="text-xs text-t2/60 mt-0.5">{timeAgo(item.updatedAt)}</p>
        </div>
      </Link>

      {/* 삭제 컨트롤 — 호버 시 표시 */}
      <div className={[
        "absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1",
        "transition-opacity",
        confirming ? "opacity-100" : "opacity-0 group-hover:opacity-100",
      ].join(" ")}>
        {confirming ? (
          <>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="text-[10px] px-2 py-1 bg-red text-white rounded-md hover:bg-red/80 transition-colors disabled:opacity-50"
            >
              {deleting ? "..." : "삭제"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="text-[10px] px-2 py-1 bg-bg3 text-t2 rounded-md hover:text-t1 transition-colors"
            >
              취소
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleDelete}
            className="w-6 h-6 flex items-center justify-center text-t2 hover:text-red rounded-md hover:bg-bg3 transition-colors"
            aria-label="삭제"
          >
            <TrashIcon />
          </button>
        )}
      </div>
    </li>
  );
}

// ─────────────────────────────────────────────
// 에피소드 목록
// ─────────────────────────────────────────────

function RecentCombinedList({
  items,
  onItemClick,
  onDeleted,
}: {
  items: RecentItem[];
  onItemClick?: () => void;
  onDeleted: (type: "chat" | "play", id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <p className="px-4 py-6 text-sm text-t2 text-center">
        에피소드 기록이 없어요.
      </p>
    );
  }

  return (
    <ul>
      {items.map((item) => (
        <EpisodeItem
          key={`${item.type}-${item.data.id}`}
          item={item}
          onItemClick={onItemClick}
          onDeleted={onDeleted}
        />
      ))}
    </ul>
  );
}

// ─────────────────────────────────────────────
// 사이드바 콘텐츠
// ─────────────────────────────────────────────

function SidebarContent({ onItemClick }: { onItemClick?: () => void }) {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const chatKey  = isAuthenticated ? "/api/chat/sessions?limit=10" : null;
  const playKey  = isAuthenticated ? "/api/play-sessions?limit=10" : null;

  const { data: sessionsData } = useSWR<{ sessions: ChatSessionItem[] }>(chatKey, fetcher);
  const { data: playSessionsData } = useSWR<{ sessions: PlaySessionItem[] }>(playKey, fetcher);

  const recentItems: RecentItem[] = [
    ...(sessionsData?.sessions ?? []).map(
      (s): RecentItem => ({ type: "chat", data: s, updatedAt: s.updatedAt })
    ),
    ...(playSessionsData?.sessions ?? []).map(
      (s): RecentItem => ({ type: "play", data: s, updatedAt: s.updatedAt })
    ),
  ]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 15);

  function handleDeleted(type: "chat" | "play", id: string) {
    // SWR 캐시에서 해당 항목 낙관적 제거
    if (type === "chat" && chatKey) {
      mutate(
        chatKey,
        (prev?: { sessions: ChatSessionItem[] }) => ({
          sessions: (prev?.sessions ?? []).filter((s) => s.id !== id),
        }),
        { revalidate: false }
      );
    } else if (type === "play" && playKey) {
      mutate(
        playKey,
        (prev?: { sessions: PlaySessionItem[] }) => ({
          sessions: (prev?.sessions ?? []).filter((s) => s.id !== id),
        }),
        { revalidate: false }
      );
    }
  }

  return (
    <>
      <div className="px-4 py-3 border-b border-bg3 shrink-0">
        <p className="text-sm font-semibold text-t1">에피소드</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {!isAuthenticated && status !== "loading" && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-t2 leading-relaxed">
              로그인하면 대화 기록이 보여요.
            </p>
          </div>
        )}

        {status === "loading" && (
          <div className="flex flex-col gap-2 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-bg3 animate-pulse shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="h-3 bg-bg3 rounded animate-pulse" />
                  <div className="h-3 bg-bg3 rounded animate-pulse w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {isAuthenticated && (
          <RecentCombinedList
            items={recentItems}
            onItemClick={onItemClick}
            onDeleted={handleDeleted}
          />
        )}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────
// 메인 컴포넌트
// ─────────────────────────────────────────────

type SidebarProps = {
  mobileOpen: boolean;
  onClose: () => void;
};

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  return (
    <>
      <div
        className={[
          "fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-300",
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        ].join(" ")}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={[
          "fixed left-0 top-14 bottom-0 w-72 z-50",
          "bg-bg2 border-r border-bg3 flex flex-col overflow-hidden",
          "transition-transform duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:relative md:top-auto md:bottom-auto md:left-auto md:z-auto",
          "md:translate-x-0 md:flex md:w-60 md:shrink-0",
        ].join(" ")}
        aria-label="사이드바"
      >
        <SidebarContent onItemClick={onClose} />
      </aside>
    </>
  );
}
