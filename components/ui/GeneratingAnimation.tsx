"use client";

export default function GeneratingAnimation() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10 px-4">
      <div className="relative w-32 h-40 rounded-lg overflow-hidden border border-bg3">
        <div className="absolute inset-0 bg-gradient-to-br from-red/20 via-purple-500/20 to-blue-500/20 animate-pulse" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-red border-t-transparent rounded-full animate-spin" />
        </div>
        {/* 스캔라인 효과 — tailwind.config.ts animate-scanline 사용 */}
        <div className="absolute inset-x-0 h-0.5 bg-red/50 animate-scanline" />
      </div>
      <p className="text-sm text-t2 animate-pulse">이미지를 생성하고 있습니다...</p>
      <p className="text-xs text-t2">Stable Diffusion이 그리는 중</p>
    </div>
  );
}
