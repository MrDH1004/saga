"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";

type AdminStats = {
  totalUsers: number;
  totalStories: number;
  totalCharacters: number;
  totalChatSessions: number;
  todayUsers: number;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (status === "authenticated" && session?.user?.role !== "ADMIN") router.replace("/");
  }, [status, session, router]);

  const { data, isLoading, error } = useSWR<AdminStats>(
    status === "authenticated" && session?.user?.role === "ADMIN"
      ? "/api/admin/stats"
      : null,
    fetcher
  );

  if (status === "loading" || (status === "authenticated" && session?.user?.role !== "ADMIN")) {
    return null;
  }

  const stats: { label: string; value: number | undefined; sub?: string }[] = [
    { label: "전체 유저", value: data?.totalUsers },
    { label: "오늘 신규 가입", value: data?.todayUsers, sub: "KST 기준" },
    { label: "전체 스토리", value: data?.totalStories },
    { label: "전체 캐릭터", value: data?.totalCharacters },
    { label: "전체 채팅 세션", value: data?.totalChatSessions },
  ];

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-t1">관리자 패널</h1>
        <p className="text-sm text-t3 mt-1">SAGA 플랫폼 통계</p>
      </div>

      {error && (
        <p className="text-sm text-red mb-4">통계를 불러오지 못했습니다.</p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map(({ label, value, sub }) => (
          <div
            key={label}
            className="bg-bg2 border border-bg3 rounded-xl p-4 flex flex-col gap-1"
          >
            <p className="text-xs text-t3">{label}</p>
            {isLoading ? (
              <div className="h-7 w-16 bg-bg3 rounded animate-pulse mt-1" />
            ) : (
              <p className="text-2xl font-bold text-t1">
                {value?.toLocaleString() ?? "—"}
              </p>
            )}
            {sub && <p className="text-[11px] text-t3">{sub}</p>}
          </div>
        ))}
      </div>
    </main>
  );
}
