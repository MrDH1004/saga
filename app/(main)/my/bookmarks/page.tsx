"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import Link from "next/link";
import { StoryCard } from "@/components/ui/StoryCard";
import type { StoryListItem } from "@/lib/serializers/story";

type BookmarkItem = {
  id: string;
  storyId: string;
  createdAt: string;
  story: StoryListItem;
};

type BookmarksResponse = {
  bookmarks: BookmarkItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error("로드 실패");
    return r.json();
  });

export default function BookmarksPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  const { data, isLoading, error } = useSWR<BookmarksResponse>(
    status === "authenticated" ? "/api/users/me/bookmarks" : null,
    fetcher
  );

  if (status === "loading") return null;

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/my" className="text-t3 hover:text-t1 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </Link>
        <h1 className="text-xl font-bold text-t1">내 북마크</h1>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-bg2 rounded-xl aspect-[3/4] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <p className="text-center text-red py-16 text-sm">북마크를 불러오지 못했습니다.</p>
      )}

      {!isLoading && !error && data?.bookmarks.length === 0 && (
        <div className="text-center py-20 text-t2">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-t3">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <p className="text-sm">아직 북마크한 스토리가 없습니다.</p>
          <Link href="/stories" className="inline-block mt-3 text-sm text-red hover:underline">
            스토리 탐색하기
          </Link>
        </div>
      )}

      {!isLoading && data && data.bookmarks.length > 0 && (
        <>
          <p className="text-xs text-t3 mb-4">총 {data.pagination.total}개</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {data.bookmarks.map(({ story }) => (
              <StoryCard
                key={story.id}
                id={story.id}
                title={story.title}
                author={story.author}
                coverImage={story.coverImage}
                genre={story.genre}
                viewCount={story.viewCount}
                likeCount={story.likeCount}
                variant="grid"
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
