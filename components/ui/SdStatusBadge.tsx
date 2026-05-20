"use client";

type Props = { status: "checking" | "ok" | "error" };

export default function SdStatusBadge({ status }: Props) {
  if (status === "checking") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-t2 px-2 py-0.5 bg-bg3 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-t2 animate-pulse" />
        SD 확인 중
      </span>
    );
  }
  if (status === "ok") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-green-400 px-2 py-0.5 bg-green-400/10 border border-green-400/30 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
        SD 연결됨
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-[10px] text-red px-2 py-0.5 bg-red/10 border border-red/30 rounded-full">
      <span className="w-1.5 h-1.5 rounded-full bg-red" />
      SD 오프라인
    </span>
  );
}
