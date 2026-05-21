"use client";

// 시작설정 모달 — factionPresets 기반 동적 세력/소속 드롭다운
import { useState } from "react";

// ─────────────────────────────────────────────
// 타입
// ─────────────────────────────────────────────

export type GenderType = "남" | "여";

export type PlayerSetup = {
  name: string;
  gender: GenderType;
  factionType: string;
  faction: string;
  background: string;
};

export type FactionPresets = {
  factionTypes: string[];
  factions: Record<string, string[]>;
  backgrounds: string[];
};

type Props = {
  storyTitle: string;
  genre: string[];
  factionPresets?: FactionPresets;
  onConfirm: (setup: PlayerSetup) => void;
};

// ─────────────────────────────────────────────
// 하드코딩 폴백 프리셋
// ─────────────────────────────────────────────

const WUXIA_PRESETS: FactionPresets = {
  factionTypes: ["정파", "사파", "마교", "독립"],
  factions: {
    정파: ["화산파", "무당파", "소림사", "개방", "남궁세가", "하북팽가", "태산파"],
    사파: ["귀도", "혈교", "독룡문", "흑도련", "사천당가", "오독교"],
    마교: ["명교", "일월신교", "흑마교", "혈마교"],
    독립: ["강호 떠돌이", "무소속 협객", "은거 고수", "상단 호위"],
  },
  backgrounds: ["평민 출신 수련생", "몰락 무가 자제", "강호 고아", "상인 가문", "관리 가문"],
};

const GENERIC_PRESETS: FactionPresets = {
  factionTypes: ["선의 세력", "악의 세력", "신비 세력", "독립"],
  factions: {
    "선의 세력": ["왕국 기사단", "빛의 교단", "수호대", "성도회"],
    "악의 세력": ["암흑 길드", "도적단", "저주받은 자들", "지하 조직"],
    "신비 세력": ["마법사 협회", "고대 비밀결사", "금지된 주술단"],
    독립: ["떠돌이 모험가", "용병", "무소속", "은둔자"],
  },
  backgrounds: ["평민 출신", "귀족 가문", "유랑자", "군인 출신"],
};

// ─────────────────────────────────────────────
// 색상 팔레트 (인덱스 순환)
// ─────────────────────────────────────────────

const PALETTE = [
  { idle: "border-blue-500/40 text-blue-400",     active: "border-blue-400 bg-blue-500/20 text-blue-300"     },
  { idle: "border-red-500/40 text-red-400",       active: "border-red-400 bg-red-500/20 text-red-300"        },
  { idle: "border-purple-500/40 text-purple-400", active: "border-purple-400 bg-purple-500/20 text-purple-300" },
  { idle: "border-gray-500/40 text-gray-400",     active: "border-gray-400 bg-gray-500/20 text-gray-300"     },
  { idle: "border-yellow-500/40 text-yellow-400", active: "border-yellow-400 bg-yellow-500/20 text-yellow-300" },
];
function getPalette(idx: number) { return PALETTE[idx % PALETTE.length]; }

// ─────────────────────────────────────────────
// 컴포넌트
// ─────────────────────────────────────────────

export function StartSettingsModal({ storyTitle, genre, factionPresets, onConfirm }: Props) {
  const isWuxia = genre.some((g) => /무협|선협/.test(g));

  const presets: FactionPresets =
    factionPresets && factionPresets.factionTypes.length > 0
      ? factionPresets
      : isWuxia ? WUXIA_PRESETS : GENERIC_PRESETS;

  const defaultType = presets.factionTypes[0] ?? "독립";

  const [name, setName] = useState("");
  const [gender, setGender] = useState<GenderType>("남");
  const [factionType, setFactionType] = useState(defaultType);
  const [faction, setFaction] = useState(presets.factions[defaultType]?.[0] ?? "");
  const [background, setBackground] = useState("");
  const [step, setStep] = useState<1 | 2>(1);

  const currentIdx = presets.factionTypes.indexOf(factionType);
  const palette = getPalette(currentIdx >= 0 ? currentIdx : 0);
  const factionList = presets.factions[factionType] ?? [];

  function handleFactionTypeChange(ft: string) {
    setFactionType(ft);
    setFaction(presets.factions[ft]?.[0] ?? "");
  }

  function handleConfirm() {
    const fallback = isWuxia
      ? (gender === "남" ? "이름 없는 협객" : "이름 없는 여협")
      : "이름 없는 모험가";
    onConfirm({ name: name.trim() || fallback, gender, factionType, faction, background: background.trim() });
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] p-4">
      <div className="bg-bg2 border border-bg3 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">

        {/* 헤더 */}
        <div className="px-6 py-5 border-b border-bg3">
          <p className="text-xs text-t2 mb-1">시작 설정</p>
          <h2 className="text-t1 font-bold text-base truncate">{storyTitle}</h2>
        </div>

        {/* 단계 표시 */}
        <div className="flex px-6 pt-4 gap-2">
          {[1, 2].map((s) => (
            <div key={s} className={["flex-1 h-1 rounded-full transition-all", s <= step ? "bg-red" : "bg-bg3"].join(" ")} />
          ))}
        </div>

        {/* ── 스텝 1: 세력 선택 ── */}
        {step === 1 && (
          <div className="px-6 py-5">
            <p className="text-t1 font-semibold text-sm mb-4">어느 세력에 속하시겠습니까?</p>

            {/* 세력 유형 버튼 */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              {presets.factionTypes.map((ft, idx) => {
                const p = getPalette(idx);
                const isActive = factionType === ft;
                return (
                  <button key={ft} type="button" onClick={() => handleFactionTypeChange(ft)}
                    className={["py-3 px-4 rounded-xl border text-sm font-medium transition-all text-left",
                      isActive ? p.active : "border-bg3 bg-bg text-t2 hover:border-t2/40"].join(" ")}>
                    {ft}
                  </button>
                );
              })}
            </div>

            {/* 구체적 소속 */}
            <p className="text-xs text-t2 mb-2">구체적 소속</p>
            {factionList.length > 0 ? (
              <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto scrollbar-hide">
                {factionList.map((f) => (
                  <button key={f} type="button" onClick={() => setFaction(f)}
                    className={["py-2 px-3 rounded-lg border text-sm transition-all text-left",
                      faction === f ? `${palette.active} font-semibold` : "border-bg3 text-t2 hover:bg-bg3"].join(" ")}>
                    {f}
                  </button>
                ))}
              </div>
            ) : (
              <input type="text" value={faction} onChange={(e) => setFaction(e.target.value)}
                placeholder="소속을 직접 입력하세요" maxLength={30}
                className="w-full bg-bg border border-bg3 rounded-xl px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none focus:border-red/50 transition-colors" />
            )}
          </div>
        )}

        {/* ── 스텝 2: 캐릭터 설정 ── */}
        {step === 2 && (
          <div className="px-6 py-5 space-y-4">
            <p className="text-t1 font-semibold text-sm">캐릭터를 설정하세요</p>

            {/* 성별 */}
            <div>
              <p className="text-xs text-t2 mb-2">성별</p>
              <div className="flex gap-2">
                {(["남", "여"] as GenderType[]).map((g) => (
                  <button key={g} type="button" onClick={() => setGender(g)}
                    className={["flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all",
                      gender === g ? "border-red bg-red/10 text-red" : "border-bg3 text-t2 hover:bg-bg3"].join(" ")}>
                    {g === "남" ? "남 (男)" : "여 (女)"}
                  </button>
                ))}
              </div>
            </div>

            {/* 이름 */}
            <div>
              <p className="text-xs text-t2 mb-2">이름 (선택)</p>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder={isWuxia ? (gender === "남" ? "이름 없는 협객" : "이름 없는 여협") : "이름 없는 모험가"}
                maxLength={12}
                className="w-full bg-bg border border-bg3 rounded-xl px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none focus:border-red/50 transition-colors" />
            </div>

            {/* 출신 배경 — 추천 칩 + 직접 입력 */}
            <div>
              <p className="text-xs text-t2 mb-2">출신 배경 (선택)</p>
              {presets.backgrounds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {presets.backgrounds.map((bg) => (
                    <button key={bg} type="button" onClick={() => setBackground(bg)}
                      className={["px-2.5 py-1 rounded-lg border text-xs transition-all",
                        background === bg ? "border-red/60 bg-red/10 text-red" : "border-bg3 text-t2 hover:bg-bg3"].join(" ")}>
                      {bg}
                    </button>
                  ))}
                </div>
              )}
              <textarea value={background} onChange={(e) => setBackground(e.target.value)}
                placeholder="캐릭터의 출신 배경을 간략히 작성하거나 위에서 선택하세요..."
                rows={2} maxLength={200}
                className="w-full bg-bg border border-bg3 rounded-xl px-4 py-2.5 text-sm text-t1 placeholder:text-t2 outline-none focus:border-red/50 transition-colors resize-none" />
            </div>

            {/* 선택 세력 요약 */}
            <div className={`py-2.5 px-4 rounded-xl border text-sm ${palette.active}`}>
              <span className="opacity-70 mr-2">세력:</span>
              <span className="font-semibold">{faction}</span>
              <span className="opacity-60 ml-2">({factionType})</span>
            </div>
          </div>
        )}

        {/* 버튼 */}
        <div className="px-6 pb-6 flex gap-3">
          {step === 2 && (
            <button type="button" onClick={() => setStep(1)}
              className="flex-1 py-3 rounded-xl border border-bg3 text-t2 text-sm hover:bg-bg3 transition-colors">이전</button>
          )}
          {step === 1 && (
            <button type="button" onClick={() => setStep(2)}
              className="flex-1 py-3 rounded-xl bg-red text-white text-sm font-semibold hover:bg-red/90 transition-colors">다음</button>
          )}
          {step === 2 && (
            <button type="button" onClick={handleConfirm}
              className="flex-1 py-3 rounded-xl bg-red text-white text-sm font-semibold hover:bg-red/90 transition-colors">플레이 시작</button>
          )}
        </div>
      </div>
    </div>
  );
}
