// 스토리 등록 시 세력/소속 프리셋 AI 자동 생성
import { askClaude } from "@/lib/ai/claude";
import { prisma } from "@/lib/prisma";

export type FactionPresets = {
  factionTypes: string[];                    // 세력 유형 목록
  factions: Record<string, string[]>;        // 세력 유형 → 구체적 소속 목록
  backgrounds: string[];                     // 출신 배경 선택지
};

const SYSTEM_PROMPT = `당신은 인터랙티브 소설의 세계관 설계 전문가입니다.
주어진 스토리 정보를 분석하여 플레이어가 선택할 수 있는 세력 유형과 구체적 소속을 JSON으로 반환하세요.

출력 형식 (JSON만, 설명 없이):
{
  "factionTypes": ["세력유형1", "세력유형2", ...],
  "factions": {
    "세력유형1": ["소속1", "소속2", ...],
    "세력유형2": ["소속1", "소속2", ...]
  },
  "backgrounds": ["출신배경1", "출신배경2", "출신배경3"]
}

규칙:
- factionTypes: 3~5개, 해당 장르/세계관에 맞는 진영 유형
- factions: 각 유형별 2~4개 구체적 조직/집단명 (스토리 설정에 등장하는 것 우선)
- backgrounds: 3~5개 출신 배경 선택지 (플레이어 캐릭터의 과거)
- 반드시 JSON만 출력, 마크다운 코드블록 없이`;

/**
 * 스토리 정보를 기반으로 세력 프리셋을 AI로 생성하고 DB에 저장
 * - 실패 시 장르 기반 기본값으로 폴백
 * - 비동기 백그라운드 실행 (response 블로킹 없음)
 */
export async function generateAndSaveFactionPresets(storyId: string): Promise<void> {
  try {
    const story = await prisma.story.findUnique({
      where: { id: storyId },
      select: { title: true, genre: true, description: true, storyInfo: true },
    });
    if (!story) return;

    const genreStr = parseJsonArray(story.genre).join(", ") || story.genre;
    const userMessage = `스토리 제목: ${story.title}
장르: ${genreStr}
설명: ${story.description ?? ""}
세계관 정보: ${story.storyInfo ?? ""}`;

    let presets: FactionPresets;
    try {
      const raw = await askClaude(SYSTEM_PROMPT, userMessage);
      const cleaned = raw.replace(/```json|```/g, "").trim();
      presets = JSON.parse(cleaned) as FactionPresets;
      validatePresets(presets);
    } catch {
      // Claude 실패 시 장르 기반 기본값
      presets = buildFallbackPresets(genreStr);
    }

    await prisma.story.update({
      where: { id: storyId },
      data: { factionPresets: JSON.stringify(presets) },
    });
  } catch (err) {
    // 백그라운드 작업 — 실패해도 스토리 생성은 영향 없음
    console.error("[factionPresets] 생성 실패:", err);
  }
}

// ─────────────────────────────────────────────
// 헬퍼
// ─────────────────────────────────────────────

function parseJsonArray(jsonStr: string): string[] {
  try {
    const parsed: unknown = JSON.parse(jsonStr);
    if (Array.isArray(parsed)) return parsed as string[];
  } catch { /* ignore */ }
  return [];
}

function validatePresets(p: unknown): asserts p is FactionPresets {
  if (
    typeof p !== "object" || p === null ||
    !Array.isArray((p as FactionPresets).factionTypes) ||
    typeof (p as FactionPresets).factions !== "object" ||
    !Array.isArray((p as FactionPresets).backgrounds)
  ) {
    throw new Error("invalid presets shape");
  }
}

function buildFallbackPresets(genreStr: string): FactionPresets {
  const isHunter    = /헌터|각성|아포칼립스|좀비|능력자/.test(genreStr);
  const isFantasy   = /이세계|게임 판타지|드래곤|회귀 판타지|로판|로맨스판타지/.test(genreStr);
  const isWuxia     = /무협|선협/.test(genreStr);
  const isRomance   = /로맨스/.test(genreStr);
  const isSF        = /SF|사이버펑크|우주|AI|로봇/.test(genreStr);
  const isDrama     = /드라마|힐링|일상|직업|스포츠|가족/.test(genreStr);

  if (isHunter) return {
    factionTypes: ["독립 헌터", "길드 소속", "국가 소속", "용병"],
    factions: {
      "독립 헌터": ["프리랜서", "무소속 각성자"],
      "길드 소속": ["실버울프 길드", "아이언포스 길드", "스타라이트 길드"],
      "국가 소속": ["헌터청 소속", "특수대응팀"],
      "용병": ["레드팀 용병단", "블랙나이트 용병"],
    },
    backgrounds: ["평범한 직장인 출신", "군인 출신", "운동선수 출신", "학생 출신", "의료인 출신"],
  };

  if (isFantasy) return {
    factionTypes: ["왕국 소속", "모험가 길드", "마법사 조합", "독립"],
    factions: {
      "왕국 소속": ["왕국 기사단", "왕실 근위대", "국경 수비대"],
      "모험가 길드": ["실버랭크 모험가", "골드랭크 모험가", "플래티넘 모험가"],
      "마법사 조합": ["견습 마법사", "정식 마법사", "고위 마법사"],
      "독립": ["방랑 검사", "무소속 마법사", "상인"],
    },
    backgrounds: ["평민 출신", "몰락 귀족 자제", "고아 출신", "상인 가문", "마법사 가문"],
  };

  if (isWuxia) return {
    factionTypes: ["정파", "사파", "중립", "마교"],
    factions: {
      "정파": ["청운문", "태화파", "천령각", "사자단"],
      "사파": ["혈도문", "독사방", "흑풍단"],
      "중립": ["낭인", "행상", "무소속 협객"],
      "마교": ["혈마문", "마교 본단", "마교 외문"],
    },
    backgrounds: ["평민 출신 수련생", "몰락 무가 자제", "강호 고아", "상인 가문", "관리 가문"],
  };

  if (isRomance) return {
    factionTypes: ["주인공 측", "상대방 측", "제3자"],
    factions: {
      "주인공 측": ["가족", "직장 동료", "친구"],
      "상대방 측": ["연인", "경쟁자"],
      "제3자": ["관찰자", "조력자"],
    },
    backgrounds: ["직장인", "학생", "프리랜서", "자영업자", "연구직"],
  };

  if (isSF) return {
    factionTypes: ["연방 소속", "반군", "기업 요원", "독립"],
    factions: {
      "연방 소속": ["연방군", "우주함대", "특수작전부대"],
      "반군": ["해방전선", "저항군", "언더그라운드"],
      "기업 요원": ["메가콥 연구원", "보안요원", "해커"],
      "독립": ["무소속 파일럿", "용병", "탐험가"],
    },
    backgrounds: ["군인 출신", "과학자 출신", "민간인 출신", "AI 연구자", "우주 이주민"],
  };

  if (isDrama) return {
    factionTypes: ["가족", "직장", "학교", "지역사회"],
    factions: {
      "가족": ["핵가족", "대가족", "한부모 가정"],
      "직장": ["대기업", "스타트업", "공공기관", "자영업"],
      "학교": ["고등학교", "대학교", "대학원"],
      "지역사회": ["아파트 주민", "마을 공동체"],
    },
    backgrounds: ["서울 출신", "지방 출신", "해외 거주 경험", "사회초년생", "경력직"],
  };

  // 기본값
  return {
    factionTypes: ["주인공 진영", "적대 세력", "중립"],
    factions: {
      "주인공 진영": ["동료 집단"],
      "적대 세력": ["대립 세력"],
      "중립": ["무소속"],
    },
    backgrounds: ["일반 출신", "특수 경력 출신"],
  };
}
