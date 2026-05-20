// 장르 대분류/소분류 계층 구조
// 기준: 카카오페이지 / 네이버 웹소설 플랫폼 장르 체계

export type GenreCategory = {
  label: string;
  sub: readonly string[];
};

export const GENRE_CATEGORIES: GenreCategory[] = [
  {
    label: "판타지",
    sub: ["이세계 판타지", "게임 판타지", "헌터물/각성물", "드래곤/종족물", "회귀 판타지"],
  },
  {
    label: "현대판타지",
    sub: ["현대 헌터/각성물", "현대 능력자물", "아포칼립스/좀비물", "현대 회귀물"],
  },
  {
    label: "무협",
    sub: ["정통무협", "선협", "현대무협", "무협판타지", "무협 회귀물"],
  },
  {
    label: "로맨스",
    sub: ["현대 로맨스", "재벌/신분차 로맨스", "직장/사내 로맨스", "계약 연애", "삼각관계"],
  },
  {
    label: "로맨스판타지",
    sub: ["빙의/환생 로판", "악녀/악역 빙의물", "귀족/황실 로판", "복수/재기 로판", "역하렘/하렘"],
  },
  {
    label: "BL",
    sub: ["현대 BL", "판타지 BL", "오메가버스", "무협 BL", "로판 BL"],
  },
  {
    label: "드라마/현실",
    sub: ["힐링/일상", "직업물", "스포츠", "역사물", "가족/성장물"],
  },
  {
    label: "SF/스릴러",
    sub: ["SF/사이버펑크", "우주/AI/로봇물", "공포/호러", "미스터리/추리", "심리스릴러"],
  },
];

/** 소분류 → 대분류 역방향 조회 */
export function getCategoryLabel(sub: string): string | null {
  return GENRE_CATEGORIES.find((c) => (c.sub as readonly string[]).includes(sub))?.label ?? null;
}

/** 모든 소분류 flat 배열 */
export const ALL_GENRES = GENRE_CATEGORIES.flatMap((c) => [...c.sub]);

// 하위 호환
export const GENRES = ALL_GENRES;
export type Genre = string;
