// 장르 대분류/소분류 계층 구조
// 스토리 생성·수정·필터링에서 공유

export type GenreCategory = {
  label: string;
  sub: readonly string[];
};

export const GENRE_CATEGORIES: GenreCategory[] = [
  {
    label: "판타지/이세계",
    sub: ["게임판타지", "헌터물", "각성", "드래곤/종족물"],
  },
  {
    label: "현대판타지",
    sub: ["현대 헌터", "현대 능력자", "아포칼립스", "좀비물"],
  },
  {
    label: "무협",
    sub: ["정통무협", "선협", "현대무협", "무협판타지"],
  },
  {
    label: "로맨스",
    sub: ["현대 로맨스", "재벌물", "직장 로맨스", "계약 연애"],
  },
  {
    label: "로맨스판타지",
    sub: ["빙의/환생", "악녀물", "귀족/황실", "복수 로판"],
  },
  {
    label: "BL",
    sub: ["현대 BL", "판타지 BL", "오메가버스", "무협 BL"],
  },
  {
    label: "드라마/현실",
    sub: ["힐링", "직업물", "스포츠", "역사", "가족", "성장물"],
  },
  {
    label: "SF/스릴러",
    sub: ["SF", "사이버펑크", "공포", "미스터리", "추리", "심리스릴러"],
  },
];

/** 소분류 → 대분류 역방향 조회 */
export function getCategoryLabel(sub: string): string | null {
  return GENRE_CATEGORIES.find((c) => (c.sub as readonly string[]).includes(sub))?.label ?? null;
}

/** 모든 소분류 flat 배열 (하위 호환) */
export const ALL_GENRES = GENRE_CATEGORIES.flatMap((c) => [...c.sub]);
export const GENRES = ALL_GENRES;
export type Genre = string;
