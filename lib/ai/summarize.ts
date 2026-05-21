// 대화 줄거리(ConversationSummary) 생성 및 저장 유틸리티
// 세션 종료 시 또는 20턴마다 호출하여 대화 내용을 요약·저장한다.
import { prisma } from "@/lib/prisma";
import { askClaude } from "@/lib/ai/claude";

// ─────────────────────────────────────────────
// 내부 상수
// ─────────────────────────────────────────────

/** 줄거리 생성 시스템 프롬프트 */
const SUMMARY_SYSTEM = `당신은 대화 내용을 요약하는 전문가입니다.
핵심 사건, 관계 변화, 감정 흐름을 3~5문장으로 요약하세요.
인물의 이름과 중요 결정사항은 반드시 포함하세요.
불필요한 인사말이나 설명 없이 요약 본문만 출력하세요.`;

/** 자동 줄거리 저장 간격 (USER 메시지 기준) */
const AUTO_SUMMARIZE_INTERVAL = 20;

// ─────────────────────────────────────────────
// 내부 헬퍼
// ─────────────────────────────────────────────

/**
 * 메시지 배열을 프롬프트 텍스트로 변환
 */
function formatMessages(
  messages: Array<{ role: string; content: string }>
): string {
  return messages
    .map((m) => {
      const label = m.role === "USER" || m.role === "user" ? "사용자" : "AI";
      return `${label}: ${m.content}`;
    })
    .join("\n");
}

// ─────────────────────────────────────────────
// 공개 함수: summarizeChatSession
// ─────────────────────────────────────────────

/**
 * 채팅 세션의 전체 메시지를 요약하여 ConversationSummary에 upsert
 *
 * @param chatSessionId  ChatSession.id
 */
export async function summarizeChatSession(chatSessionId: string): Promise<void> {
  const messages = await prisma.message.findMany({
    where: { sessionId: chatSessionId },
    orderBy: { createdAt: "asc" },
    select: { role: true, content: true },
  });

  if (messages.length === 0) return;

  const turnCount = messages.filter(
    (m) => m.role === "USER" || m.role === "user"
  ).length;

  const dialogText = formatMessages(messages);
  const userMessage = `다음 대화를 요약해주세요:\n\n${dialogText}`;

  const summary = await askClaude(SUMMARY_SYSTEM, userMessage);

  await prisma.conversationSummary.upsert({
    where: { chatSessionId },
    create: {
      sessionType: "CHAT",
      chatSessionId,
      summary,
      turnCount,
      lastSummarizedAt: new Date(),
    },
    update: {
      summary,
      turnCount,
      lastSummarizedAt: new Date(),
    },
  });
}

// ─────────────────────────────────────────────
// 공개 함수: summarizePlaySession
// ─────────────────────────────────────────────

/**
 * 플레이 세션의 전체 메시지를 요약하여 ConversationSummary에 upsert
 *
 * @param playSessionId  PlaySession.id
 */
export async function summarizePlaySession(playSessionId: string): Promise<void> {
  const messages = await prisma.playMessage.findMany({
    where: { sessionId: playSessionId },
    orderBy: { createdAt: "asc" },
    select: { role: true, content: true },
  });

  if (messages.length === 0) return;

  const turnCount = messages.filter(
    (m) => m.role === "USER" || m.role === "user"
  ).length;

  const dialogText = formatMessages(messages);
  const userMessage = `다음 스토리 플레이 대화를 요약해주세요:\n\n${dialogText}`;

  const summary = await askClaude(SUMMARY_SYSTEM, userMessage);

  await prisma.conversationSummary.upsert({
    where: { playSessionId },
    create: {
      sessionType: "PLAY",
      playSessionId,
      summary,
      turnCount,
      lastSummarizedAt: new Date(),
    },
    update: {
      summary,
      turnCount,
      lastSummarizedAt: new Date(),
    },
  });
}

// ─────────────────────────────────────────────
// 공개 함수: checkAndSummarize
// ─────────────────────────────────────────────

/**
 * USER 메시지 수가 AUTO_SUMMARIZE_INTERVAL의 배수일 때만 요약 실행
 * 비동기 실행용 — await 없이 호출하고 오류는 무시한다.
 *
 * @param type       세션 타입 ("CHAT" | "PLAY")
 * @param sessionId  ChatSession.id 또는 PlaySession.id
 */
export async function checkAndSummarize(
  type: "CHAT" | "PLAY",
  sessionId: string
): Promise<void> {
  try {
    if (type === "CHAT") {
      const count = await prisma.message.count({
        where: {
          sessionId,
          role: { in: ["USER", "user"] },
        },
      });
      if (count > 0 && count % AUTO_SUMMARIZE_INTERVAL === 0) {
        await summarizeChatSession(sessionId);
      }
    } else {
      const count = await prisma.playMessage.count({
        where: {
          sessionId,
          role: { in: ["USER", "user"] },
        },
      });
      if (count > 0 && count % AUTO_SUMMARIZE_INTERVAL === 0) {
        await summarizePlaySession(sessionId);
      }
    }
  } catch (err) {
    // 자동 요약 실패는 플레이에 영향을 주지 않도록 무시
    console.error(`[summarize] checkAndSummarize 오류 (${type}:${sessionId}):`, err);
  }
}
