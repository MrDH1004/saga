"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";

// ─── 타입 ────────────────────────────────────────────────
type Props = {
  open: boolean;
  onClose: () => void;
  defaultPrompt?: string;
  onGenerated?: (dataUrl: string) => void;
};

type GenerateResult = {
  base64: string;
  seed: number;
};

type AspectPreset = {
  label: string;
  w: number;
  h: number;
  ratio: string;
};

// ─── 상수 ────────────────────────────────────────────────
const SAMPLERS = [
  "DPM++ 2M Karras",
  "DPM++ SDE Karras",
  "DPM++ 2M",
  "Euler a",
  "Euler",
  "DDIM",
  "UniPC",
  "LMS Karras",
];

const ASPECT_PRESETS: AspectPreset[] = [
  { label: "세로 2:3",  w: 512,  h: 768,  ratio: "portrait" },
  { label: "정방형",    w: 512,  h: 512,  ratio: "square" },
  { label: "가로 3:2",  w: 768,  h: 512,  ratio: "landscape" },
  { label: "HD 세로",   w: 640,  h: 960,  ratio: "hd-portrait" },
];

const DEFAULT_NEG =
  "lowres, bad anatomy, bad hands, text, error, blurry, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username";

// ─── 아이콘 헬퍼 ──────────────────────────────────────────
function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

// ─── 슬라이더 + 숫자 표시 ────────────────────────────────
function SliderField({
  label, value, min, max, step = 1,
  onChange,
}: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-t2">{label}</span>
        <span className="text-xs font-mono text-t1 bg-bg3 px-1.5 py-0.5 rounded min-w-[2.5rem] text-center">{value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 appearance-none bg-bg3 rounded-full accent-red cursor-pointer"
      />
      <div className="flex justify-between text-[10px] text-t2">
        <span>{min}</span><span>{max}</span>
      </div>
    </div>
  );
}

// ─── SD 연결 상태 배지 ───────────────────────────────────
function SdStatusBadge({ status }: { status: "checking" | "ok" | "error" }) {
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

// ─── 생성 중 애니메이션 ──────────────────────────────────
function GeneratingAnimation() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10 px-4">
      {/* SD 스타일 노이즈→이미지 진행 애니메이션 */}
      <div className="relative w-32 h-40 rounded-lg overflow-hidden border border-bg3">
        <div className="absolute inset-0 bg-gradient-to-br from-red/20 via-purple-500/20 to-blue-500/20 animate-pulse" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-red border-t-transparent rounded-full animate-spin" />
        </div>
        {/* 스캔라인 효과 */}
        <div
          className="absolute inset-x-0 h-0.5 bg-red/50"
          style={{ animation: "scanline 2s linear infinite" }}
        />
      </div>
      <p className="text-sm text-t2 animate-pulse">이미지를 생성하고 있습니다...</p>
      <p className="text-xs text-t2">Stable Diffusion이 그리는 중</p>
    </div>
  );
}

// ─── 메인 컴포넌트 ────────────────────────────────────────
export default function ImageGenModal({ open, onClose, defaultPrompt = "", onGenerated }: Props) {
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [negativePrompt, setNegativePrompt] = useState(DEFAULT_NEG);
  const [sampler, setSampler] = useState("DPM++ 2M Karras");
  const [steps, setSteps] = useState(28);
  const [cfgScale, setCfgScale] = useState(7);
  const [width, setWidth] = useState(512);
  const [height, setHeight] = useState(768);
  const [seed, setSeed] = useState(-1);
  const [activePreset, setActivePreset] = useState<string>("portrait");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [sdStatus, setSdStatus] = useState<"checking" | "ok" | "error">("checking");
  const [showAdvanced, setShowAdvanced] = useState(false);

  // SD 연결 상태 확인
  useEffect(() => {
    if (!open) return;
    setSdStatus("checking");
    fetch("/api/sd/health")
      .then((r) => setSdStatus(r.ok ? "ok" : "error"))
      .catch(() => setSdStatus("error"));
  }, [open]);

  // 프롬프트 defaultPrompt 동기화
  useEffect(() => {
    if (open && defaultPrompt) setPrompt(defaultPrompt);
  }, [open, defaultPrompt]);

  const applyPreset = useCallback((preset: AspectPreset) => {
    setWidth(preset.w);
    setHeight(preset.h);
    setActivePreset(preset.ratio);
  }, []);

  const randomizeSeed = useCallback(() => {
    setSeed(Math.floor(Math.random() * 2147483647));
  }, []);

  async function handleGenerate() {
    if (!prompt.trim()) { setErrorMsg("프롬프트를 입력해주세요."); return; }
    if (sdStatus === "error") { setErrorMsg("SD 서버가 오프라인입니다. Stable Diffusion WebUI(:7860)를 먼저 실행해주세요."); return; }
    setErrorMsg(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/generate/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          negativePrompt: negativePrompt.trim() || undefined,
          width, height, steps, cfgScale,
          seed: seed === -1 ? -1 : seed,
          samplerName: sampler,
        }),
      });
      const data = await res.json() as { base64?: string; seed?: number; error?: string };
      if (!res.ok) { setErrorMsg(data.error ?? "이미지 생성에 실패했습니다."); return; }
      setResult({ base64: data.base64 ?? "", seed: data.seed ?? -1 });
    } catch {
      setErrorMsg("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  function handleApply() {
    if (!result) return;
    onGenerated?.(result.base64);
    onClose();
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.base64;
    a.download = `saga-${result.seed}.png`;
    a.click();
  }

  if (!open) return null;

  return (
    <>
      <style>{`
        @keyframes scanline {
          0%   { top: 0; }
          100% { top: 100%; }
        }
      `}</style>

      {/* 오버레이 — 하단 탭바(z-[60])보다 위 */}
      <div className="fixed inset-0 bg-black/70 z-[65] backdrop-blur-sm" onClick={onClose} aria-hidden="true" />

      {/* 패널 — 탭바(z-[60])보다 위 */}
      <div className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:top-1/2 sm:-translate-y-1/2 z-[70]
        w-full sm:w-[680px] max-h-[92dvh] sm:max-h-[88vh]
        bg-bg2 border border-bg3 sm:rounded-2xl shadow-2xl
        flex flex-col overflow-hidden">

        {/* ── 헤더 ── */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-bg3 shrink-0">
          <div className="flex items-center gap-2">
            {/* 화성 아이콘 */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" className="text-red" aria-hidden="true">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
            <span className="text-sm font-semibold text-t1">AI 이미지 생성</span>
          </div>
          <div className="flex items-center gap-2">
            <SdStatusBadge status={sdStatus} />
            <button type="button" onClick={onClose}
              className="w-7 h-7 flex items-center justify-center text-t2 hover:text-t1 rounded-lg hover:bg-bg3 transition-colors"
              aria-label="닫기">
              <Icon d="M18 6 6 18M6 6l12 12" size={15} />
            </button>
          </div>
        </div>

        {/* ── 바디 (스크롤) ── */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="p-4 flex flex-col gap-5">

            {/* ── 프롬프트 ── */}
            <section className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-t1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
                  프롬프트 (긍정)
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={3}
                  placeholder="masterpiece, best quality, 1girl, fantasy castle background..."
                  className="bg-bg border border-bg3 focus:border-red/60 rounded-xl px-3 py-2.5 text-sm text-t1 placeholder:text-t2/50 outline-none resize-none transition-colors font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-t1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red inline-block" />
                  네거티브 프롬프트
                </label>
                <textarea
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  rows={2}
                  placeholder="lowres, bad anatomy, blurry..."
                  className="bg-bg border border-bg3 focus:border-red/40 rounded-xl px-3 py-2.5 text-sm text-t1 placeholder:text-t2/50 outline-none resize-none transition-colors font-mono"
                />
              </div>
            </section>

            {/* ── 구분선 ── */}
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-bg3" />
              <span className="text-[10px] text-t2 uppercase tracking-wider">생성 설정</span>
              <div className="flex-1 h-px bg-bg3" />
            </div>

            {/* ── 샘플러 + 시드 (1행) ── */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-t2">샘플러</label>
                <select
                  value={sampler} onChange={(e) => setSampler(e.target.value)}
                  className="bg-bg border border-bg3 focus:border-red/50 rounded-xl px-3 py-2 text-sm text-t1 outline-none transition-colors cursor-pointer">
                  {SAMPLERS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-t2">시드 (-1: 랜덤)</label>
                <div className="flex gap-1.5">
                  <input
                    type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))}
                    className="flex-1 bg-bg border border-bg3 focus:border-red/50 rounded-xl px-3 py-2 text-sm text-t1 outline-none transition-colors font-mono min-w-0"
                  />
                  <button type="button" onClick={randomizeSeed} title="랜덤 시드"
                    className="shrink-0 w-9 h-9 flex items-center justify-center bg-bg border border-bg3 hover:border-t2/50 rounded-xl text-t2 hover:text-t1 transition-colors">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/>
                      <polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/>
                    </svg>
                  </button>
                  {result && (
                    <button type="button" onClick={() => setSeed(result.seed)} title="이전 시드 재사용"
                      className="shrink-0 px-2 h-9 flex items-center justify-center bg-bg border border-bg3 hover:border-red/40 rounded-xl text-[10px] text-t2 hover:text-red transition-colors">
                      재사용
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ── 스텝 / CFG ── */}
            <div className="grid grid-cols-2 gap-4">
              <SliderField label="샘플링 스텝" value={steps} min={10} max={50} onChange={setSteps} />
              <SliderField label="CFG Scale" value={cfgScale} min={1} max={20} onChange={setCfgScale} />
            </div>

            {/* ── 이미지 크기 ── */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs text-t2">이미지 크기</span>

              {/* 프리셋 버튼 */}
              <div className="flex gap-2 flex-wrap">
                {ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.ratio} type="button"
                    onClick={() => applyPreset(preset)}
                    className={[
                      "flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl border text-xs transition-colors",
                      activePreset === preset.ratio
                        ? "border-red/60 bg-red/10 text-red"
                        : "border-bg3 bg-bg text-t2 hover:border-t2/50 hover:text-t1",
                    ].join(" ")}>
                    {/* 미니 비율 박스 */}
                    <span className="block border border-current rounded-[2px]"
                      style={{
                        width: preset.w > preset.h ? 18 : preset.w === preset.h ? 14 : 12,
                        height: preset.h > preset.w ? 18 : preset.w === preset.h ? 14 : 12,
                      }} />
                    <span className="font-medium">{preset.label}</span>
                    <span className="text-[10px] opacity-70">{preset.w}×{preset.h}</span>
                  </button>
                ))}
              </div>

              {/* 고급: 직접 슬라이더 */}
              <button type="button" onClick={() => setShowAdvanced((p) => !p)}
                className="flex items-center gap-1 text-xs text-t2 hover:text-t1 transition-colors self-start">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                  className={`transition-transform ${showAdvanced ? "rotate-90" : ""}`}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                직접 설정
              </button>

              {showAdvanced && (
                <div className="grid grid-cols-2 gap-4 pt-1">
                  <SliderField label={`너비: ${width}px`} value={width} min={256} max={1024} step={64} onChange={setWidth} />
                  <SliderField label={`높이: ${height}px`} value={height} min={256} max={1024} step={64} onChange={setHeight} />
                </div>
              )}
            </div>

            {/* ── 에러 ── */}
            {errorMsg && (
              <div className="flex items-start gap-2 px-3 py-2.5 bg-red/10 border border-red/30 rounded-xl text-red text-xs">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                {errorMsg}
              </div>
            )}

            {/* ── 생성 중 애니메이션 ── */}
            {loading && <GeneratingAnimation />}

            {/* ── 결과 이미지 ── */}
            {!loading && result && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-px bg-bg3" />
                  <span className="text-[10px] text-t2 uppercase tracking-wider">결과</span>
                  <div className="flex-1 h-px bg-bg3" />
                </div>

                <div className="relative w-full rounded-xl overflow-hidden border border-bg3 bg-bg"
                  style={{ aspectRatio: `${width}/${height}` }}>
                  <Image src={result.base64} alt="생성된 이미지" fill className="object-contain" unoptimized />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-t2 font-mono">Seed: {result.seed}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={handleDownload}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-bg3 hover:border-t2/50 text-t2 hover:text-t1 rounded-lg transition-colors">
                      <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" size={13} />
                      다운로드
                    </button>
                    {onGenerated && (
                      <button type="button" onClick={handleApply}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-red hover:bg-red/80 text-white rounded-lg transition-colors font-medium">
                        <Icon d="M5 12l5 5L20 7" size={13} />
                        커버에 적용
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── 푸터: 생성 버튼 — 모바일 하단 탭바(h-16) 위에 표시 */}
        <div className="px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3 border-t border-bg3 shrink-0 bg-bg2">
          <button
            type="button" onClick={handleGenerate}
            disabled={loading || sdStatus === "error"}
            className="w-full flex items-center justify-center gap-2 bg-red hover:bg-red/80 disabled:bg-red/30 disabled:cursor-not-allowed text-white text-sm font-semibold py-3 rounded-xl transition-colors">
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                생성 중...
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
                이미지 생성
              </>
            )}
          </button>
          {sdStatus === "error" && (
            <p className="text-center text-[10px] text-red mt-1.5">
              SD 서버를 먼저 실행해주세요 (npm run dev 시 자동 실행)
            </p>
          )}
        </div>
      </div>
    </>
  );
}
