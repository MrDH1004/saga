// SDXL 장르별 최적 모델·LoRA 조합 프리셋
// MD_info/SDXL_LoRA_장르별조합_주의사항.md 기반 | 8대 분류 34개 세부 장르

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

export type SdxlLora = {
  /** LoRA 파일명 (확장자 제외, 프롬프트 삽입용) */
  filename: string;
  /** LoRA 가중치 */
  weight: number;
  /** 트리거 워드 (없으면 생략) */
  triggerWord?: string;
};

export type SdxlPreset = {
  /** 고유 ID */
  id: string;
  /** 표시 이름 */
  label: string;
  /** 대분류 */
  category: string;
  /** 베이스 모델 파일명 (.safetensors 포함) */
  baseModel: string;
  /** 적용할 LoRA 목록 */
  loras: SdxlLora[];
  /** CFG Scale */
  cfgScale: number;
  /** Clip Skip (1 또는 2) */
  clipSkip: number;
  /** 생성 너비 */
  width: number;
  /** 생성 높이 */
  height: number;
  /** 권장 샘플러 */
  sampler: string;
  /** 샘플링 스텝 */
  steps: number;
};

// ─────────────────────────────────────────────
// 베이스 모델 파일명 상수
// ─────────────────────────────────────────────

const MODEL = {
  Juggernaut:  "juggernautXL_ragnarokBy.safetensors",
  DreamShaper: "dreamshaperXL_lightningDPMSDE.safetensors",
  RealVis:     "realvisxlV50_v50LightningBakedvae.safetensors",
  epiCRealism: "epicrealismXL_pureFix.safetensors",
  ZavyChroma:  "zavychromaXL_v100.safetensors",
} as const;

// ─────────────────────────────────────────────
// LoRA 정의 헬퍼
// ─────────────────────────────────────────────

const LORA = {
  manhwaArt:   (w: number): SdxlLora => ({ filename: "manhwa-artstyle-000005",                      weight: w, triggerWord: "manhwa-artstyle" }),
  kWebtoon:    (w: number): SdxlLora => ({ filename: "K-Webtoon",                                   weight: w, triggerWord: "webtoon style" }),
  manhwaStyle: (w: number): SdxlLora => ({ filename: "manhwa-style",                                weight: w, triggerWord: "manhwa_style" }),
  skinFour:    (w: number): SdxlLora => ({ filename: "skin_4-000015",                               weight: w, triggerWord: "Detailed natural skin" }),
  skinZib:     (w: number): SdxlLora => ({ filename: "skin texture style zib v1.1",                 weight: w }),
  realismYogi: (w: number): SdxlLora => ({ filename: "Realism_Lora_By_Stable_yogi_SDXL8.1",        weight: w }),
  animaDark:   (w: number): SdxlLora => ({ filename: "AnimaMythD4rkL1nes",                          weight: w }),
} as const;

// 샘플러 단축키
const S = {
  dpm2m:   "DPM++ 2M Karras",
  dpmSde:  "DPM++ SDE Karras",
  dpm3m:   "DPM++ 3M SDE Exponential",
  euler:   "Euler",          // DreamShaper Lightning 전용 (CFG ≤ 2)
} as const;

// ─────────────────────────────────────────────
// 34개 프리셋 정의
// ─────────────────────────────────────────────

export const SDXL_PRESETS: SdxlPreset[] = [

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 1. 판타지 이세계
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "fantasy-isekai", label: "이세계 소환·전이", category: "판타지 이세계",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.skinZib(0.4)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm3m, steps: 27,
  },
  {
    id: "fantasy-game", label: "게임 판타지", category: "판타지 이세계",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.manhwaArt(0.65), LORA.skinZib(0.35)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },
  {
    id: "fantasy-hunter", label: "헌터물·각성", category: "판타지 이세계",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.animaDark(0.5), LORA.skinZib(0.3)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm3m, steps: 27,
  },
  {
    id: "fantasy-dragon", label: "드래곤·종족물", category: "판타지 이세계",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.65), LORA.animaDark(0.55), LORA.skinZib(0.3)],
    cfgScale: 6, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm3m, steps: 27,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 2. 현대 판타지
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "modern-fantasy-hunter", label: "현대 헌터·능력자", category: "현대 판타지",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.kWebtoon(0.6), LORA.realismYogi(0.5), LORA.skinFour(0.3)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },
  {
    id: "modern-fantasy-apocalypse", label: "아포칼립스", category: "현대 판타지",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.kWebtoon(0.5), LORA.animaDark(0.55), LORA.realismYogi(0.4)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },
  {
    id: "modern-fantasy-zombie", label: "좀비물", category: "현대 판타지",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.kWebtoon(0.5), LORA.animaDark(0.6), LORA.skinFour(0.3)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 3. 무협
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "wuxia-classic", label: "정통 무협", category: "무협",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.manhwaArt(0.65), LORA.skinZib(0.4), LORA.realismYogi(0.3)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },
  {
    id: "wuxia-xianxia", label: "선협 (신선·도술)", category: "무협",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.skinZib(0.35)],
    cfgScale: 6, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm3m, steps: 27,
  },
  {
    id: "wuxia-modern", label: "현대 무협", category: "무협",
    baseModel: MODEL.RealVis,
    loras: [LORA.manhwaArt(0.6), LORA.skinFour(0.45), LORA.realismYogi(0.3)],
    cfgScale: 6, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 30,
  },
  {
    id: "wuxia-fantasy", label: "무협 판타지", category: "무협",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.animaDark(0.4), LORA.skinZib(0.3)],
    cfgScale: 6, clipSkip: 2, width: 1024, height: 1024,
    sampler: S.dpm3m, steps: 27,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 4. 로맨스
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "romance-modern", label: "현대 로맨스", category: "로맨스",
    baseModel: MODEL.RealVis,
    loras: [LORA.manhwaStyle(0.7), LORA.skinFour(0.45)],
    cfgScale: 6, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 30,
  },
  {
    id: "romance-chaebol", label: "재벌·신분차", category: "로맨스",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.manhwaStyle(0.65), LORA.skinFour(0.4), LORA.realismYogi(0.3)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },
  {
    id: "romance-office", label: "직장·사내 로맨스", category: "로맨스",
    baseModel: MODEL.RealVis,
    loras: [LORA.manhwaStyle(0.65), LORA.skinFour(0.45), LORA.realismYogi(0.3)],
    cfgScale: 5, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 30,
  },
  {
    id: "romance-contract", label: "계약 연애", category: "로맨스",
    baseModel: MODEL.DreamShaper,
    loras: [LORA.manhwaStyle(0.75), LORA.skinFour(0.35)],
    cfgScale: 2, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.euler, steps: 5,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 5. 로맨스 판타지
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "romanfan-possession", label: "빙의·환생", category: "로맨스 판타지",
    baseModel: MODEL.DreamShaper,
    loras: [LORA.manhwaArt(0.7), LORA.skinFour(0.35)],
    cfgScale: 2, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.euler, steps: 5,
  },
  {
    id: "romanfan-villainess", label: "악녀·악역 빙의", category: "로맨스 판타지",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.skinZib(0.4)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1024,
    sampler: S.dpm3m, steps: 27,
  },
  {
    id: "romanfan-noble", label: "귀족·황실", category: "로맨스 판타지",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.65), LORA.skinZib(0.4), LORA.skinFour(0.25)],
    cfgScale: 6, clipSkip: 2, width: 1024, height: 1024,
    sampler: S.dpm3m, steps: 27,
  },
  {
    id: "romanfan-revenge", label: "복수·재기 로판", category: "로맨스 판타지",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.animaDark(0.4), LORA.skinZib(0.3)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1024,
    sampler: S.dpm3m, steps: 27,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 6. BL
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "bl-modern", label: "현대 BL", category: "BL",
    baseModel: MODEL.RealVis,
    loras: [LORA.manhwaStyle(0.7), LORA.skinFour(0.4), LORA.realismYogi(0.3)],
    cfgScale: 6, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 30,
  },
  {
    id: "bl-fantasy", label: "판타지 BL", category: "BL",
    baseModel: MODEL.ZavyChroma,
    loras: [LORA.manhwaArt(0.7), LORA.skinZib(0.35)],
    cfgScale: 6, clipSkip: 2, width: 1024, height: 1024,
    sampler: S.dpm3m, steps: 27,
  },
  {
    id: "bl-omegaverse", label: "오메가버스", category: "BL",
    baseModel: MODEL.DreamShaper,
    loras: [LORA.manhwaArt(0.72), LORA.skinFour(0.35)],
    cfgScale: 2, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.euler, steps: 5,
  },
  {
    id: "bl-wuxia", label: "무협 BL", category: "BL",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.manhwaArt(0.65), LORA.skinZib(0.4)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 7. 드라마 / 현실
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "drama-healing", label: "힐링·일상", category: "드라마/현실",
    baseModel: MODEL.RealVis,
    loras: [LORA.manhwaStyle(0.65), LORA.skinFour(0.45)],
    cfgScale: 5, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 28,
  },
  {
    id: "drama-profession", label: "직업물 (의사·변호사·형사)", category: "드라마/현실",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.manhwaStyle(0.6), LORA.realismYogi(0.5), LORA.skinFour(0.3)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },
  {
    id: "drama-sports", label: "스포츠물", category: "드라마/현실",
    baseModel: MODEL.RealVis,
    loras: [LORA.kWebtoon(0.65), LORA.realismYogi(0.45), LORA.skinFour(0.3)],
    cfgScale: 6, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 30,
  },
  {
    id: "drama-historical", label: "역사·시대극", category: "드라마/현실",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.manhwaArt(0.65), LORA.realismYogi(0.45), LORA.skinZib(0.3)],
    cfgScale: 7, clipSkip: 2, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },
  {
    id: "drama-family", label: "가족·성장물", category: "드라마/현실",
    baseModel: MODEL.RealVis,
    loras: [LORA.manhwaStyle(0.65), LORA.skinFour(0.45)],
    cfgScale: 5, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpmSde, steps: 28,
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 8. SF / 스릴러
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: "sf-space", label: "SF·우주·AI·로봇", category: "SF/스릴러",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.kWebtoon(0.55), LORA.skinZib(0.45)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },
  {
    id: "sf-cyberpunk", label: "사이버펑크", category: "SF/스릴러",
    baseModel: MODEL.Juggernaut,
    loras: [LORA.kWebtoon(0.55), LORA.animaDark(0.4), LORA.skinZib(0.35)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 30,
  },
  {
    id: "sf-horror", label: "공포·호러", category: "SF/스릴러",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.animaDark(0.7), LORA.realismYogi(0.5)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },
  {
    id: "sf-mystery", label: "미스터리·추리", category: "SF/스릴러",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.kWebtoon(0.5), LORA.realismYogi(0.5)],
    cfgScale: 6, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },
  {
    id: "sf-thriller", label: "심리 스릴러", category: "SF/스릴러",
    baseModel: MODEL.epiCRealism,
    loras: [LORA.kWebtoon(0.5), LORA.animaDark(0.5), LORA.realismYogi(0.4)],
    cfgScale: 7, clipSkip: 1, width: 1024, height: 1536,
    sampler: S.dpm2m, steps: 35,
  },
];

// ─────────────────────────────────────────────
// ID → 프리셋 빠른 조회
// ─────────────────────────────────────────────

export const SDXL_PRESET_MAP: Record<string, SdxlPreset> = Object.fromEntries(
  SDXL_PRESETS.map((p) => [p.id, p])
);

// ─────────────────────────────────────────────
// SAGA 소분류 장르 → SDXL 프리셋 ID 매핑
// ─────────────────────────────────────────────

export const SAGA_GENRE_TO_PRESET_ID: Record<string, string> = {
  // 판타지
  "이세계 판타지":     "fantasy-isekai",
  "게임 판타지":       "fantasy-game",
  "헌터물/각성물":     "fantasy-hunter",
  "드래곤/종족물":     "fantasy-dragon",
  "회귀 판타지":       "fantasy-isekai",

  // 현대판타지
  "현대 헌터/각성물":  "modern-fantasy-hunter",
  "현대 능력자물":     "modern-fantasy-hunter",
  "아포칼립스/좀비물": "modern-fantasy-apocalypse",
  "현대 회귀물":       "modern-fantasy-hunter",

  // 무협
  "정통무협":          "wuxia-classic",
  "선협":              "wuxia-xianxia",
  "현대무협":          "wuxia-modern",
  "무협판타지":        "wuxia-fantasy",
  "무협 회귀물":       "wuxia-classic",

  // 로맨스
  "현대 로맨스":             "romance-modern",
  "재벌/신분차 로맨스":      "romance-chaebol",
  "직장/사내 로맨스":        "romance-office",
  "계약 연애":               "romance-contract",
  "삼각관계":                "romance-modern",

  // 로맨스판타지
  "빙의/환생 로판":          "romanfan-possession",
  "악녀/악역 빙의물":        "romanfan-villainess",
  "귀족/황실 로판":          "romanfan-noble",
  "복수/재기 로판":          "romanfan-revenge",
  "역하렘/하렘":             "romanfan-noble",

  // BL
  "현대 BL":           "bl-modern",
  "판타지 BL":         "bl-fantasy",
  "오메가버스":        "bl-omegaverse",
  "무협 BL":           "bl-wuxia",
  "로판 BL":           "bl-fantasy",

  // 드라마/현실
  "힐링/일상":         "drama-healing",
  "직업물":            "drama-profession",
  "스포츠":            "drama-sports",
  "역사물":            "drama-historical",
  "가족/성장물":       "drama-family",

  // SF/스릴러
  "SF/사이버펑크":     "sf-cyberpunk",
  "우주/AI/로봇물":    "sf-space",
  "공포/호러":         "sf-horror",
  "미스터리/추리":     "sf-mystery",
  "심리스릴러":        "sf-thriller",
};

/**
 * SAGA 스토리 장르 배열에서 가장 적합한 SDXL 프리셋을 반환.
 * 매핑된 장르가 없으면 null 반환.
 */
export function getPresetFromGenres(genres: string[]): SdxlPreset | null {
  for (const genre of genres) {
    const id = SAGA_GENRE_TO_PRESET_ID[genre];
    if (id && SDXL_PRESET_MAP[id]) return SDXL_PRESET_MAP[id];
  }
  return null;
}

/**
 * 프리셋의 LoRA들을 프롬프트 문자열로 변환.
 * 예: "<lora:manhwa-artstyle-000005:0.7> manhwa-artstyle"
 */
export function buildLoraPrompt(preset: SdxlPreset): string {
  const parts: string[] = [];
  for (const lora of preset.loras) {
    parts.push(`<lora:${lora.filename}:${lora.weight}>`);
    if (lora.triggerWord) parts.push(lora.triggerWord);
  }
  return parts.join(", ");
}
