// Claude CLI 연동 유틸리티
// child_process.spawn으로 Claude CLI를 호출하여 AI 응답을 반환
// Claude CLI가 이미 로그인된 상태를 가정 (claude auth login 완료)
import { spawn } from "child_process";

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

export type ClaudeMessage = {
  role: "user" | "assistant";
  content: string;
};

/** @deprecated streamClaude는 하위 호환용으로 유지됩니다. 신규 코드는 createClaudeSession / resumeClaudeSession을 사용하세요. */
export type ClaudeStreamOptions = {
  systemPrompt: string;
  messages: ClaudeMessage[];
  model?: string;
  onChunk: (text: string) => void;
  onDone: (fullText: string) => void;
  onError: (err: Error) => void;
  signal?: AbortSignal;
};

/** stream-json 출력에서 assistant 메시지 라인 (실제 포맷) */
type StreamJsonAssistantLine = {
  type: "assistant";
  message: {
    content: Array<{ type: string; text?: string }>;
  };
};

/** stream-json 출력에서 결과 라인 */
type StreamJsonResultLine = {
  type: "result";
  subtype: string;
  session_id: string;
  result: string;
};

type StreamJsonLine = StreamJsonAssistantLine | StreamJsonResultLine | { type: string };

// ─────────────────────────────────────────────
// 내부 상수
// ─────────────────────────────────────────────

const CLAUDE_TIMEOUT_MS = Number(process.env.CLAUDE_TIMEOUT_MS) || 120_000;

/** 세션 만료 판별 키워드 목록 */
const SESSION_EXPIRED_PATTERNS = [
  "session not found",
  "does not exist",
  "invalid session",
  "no such session",
];

/** stderr 문자열이 세션 만료 오류인지 확인 */
function isSessionExpiredError(stderr: string): boolean {
  const lower = stderr.toLowerCase();
  return SESSION_EXPIRED_PATTERNS.some((p) => lower.includes(p));
}

/**
 * stream-json 한 줄을 파싱. 빈 줄이나 JSON이 아닌 줄은 null 반환
 */
function parseStreamJsonLine(line: string): StreamJsonLine | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as StreamJsonLine;
  } catch {
    return null;
  }
}

/**
 * Claude CLI 프로세스를 종료하고 모든 리스너를 제거
 */
function killProc(proc: ReturnType<typeof spawn>): void {
  proc.stdout?.removeAllListeners();
  proc.stderr?.removeAllListeners();
  proc.removeAllListeners("close");
  proc.removeAllListeners("error");
  proc.kill("SIGTERM");
}

// ─────────────────────────────────────────────
// 공개 함수: createClaudeSession
// ─────────────────────────────────────────────

/**
 * Claude CLI 세션을 신규 생성하고 첫 메시지를 스트리밍으로 전송
 *
 * --output-format stream-json 으로 호출하여 session_id를 수신한다.
 * previousSummary가 있으면 systemPrompt 뒤에 이전 줄거리를 append한다.
 *
 * @param options.systemPrompt   시스템 프롬프트
 * @param options.previousSummary 이전 세션 줄거리 (있을 경우 프롬프트에 포함)
 * @param options.firstMessage   첫 사용자 메시지
 * @param options.model          Claude 모델 ID (선택)
 * @param options.onChunk        텍스트 청크 콜백
 * @param options.onDone         완료 콜백 (전체 텍스트, 세션 ID)
 * @param options.onError        오류 콜백
 * @param options.signal         AbortSignal (연결 끊김 시 프로세스 종료)
 */
export async function createClaudeSession(options: {
  systemPrompt: string;
  previousSummary?: string;
  firstMessage: string;
  model?: string;
  onChunk: (text: string) => void;
  onDone: (fullText: string, sessionId: string) => void;
  onError: (err: Error) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const {
    systemPrompt,
    previousSummary,
    firstMessage,
    model,
    onChunk,
    onDone,
    onError,
    signal,
  } = options;

  // 이전 줄거리가 있으면 시스템 프롬프트에 append
  let fullSystemPrompt = systemPrompt;
  if (previousSummary?.trim()) {
    fullSystemPrompt +=
      `\n\n[이전 대화 줄거리]\n${previousSummary.trim()}\n위 내용을 바탕으로 대화를 이어나가세요.`;
  }

  const args: string[] = ["--output-format", "stream-json", "--verbose"];

  if (fullSystemPrompt.trim().length > 0) {
    args.push("--system-prompt", fullSystemPrompt);
  }

  args.push("-p", firstMessage);

  const resolvedModel = model ?? process.env.CLAUDE_MODEL;
  if (resolvedModel) {
    args.push("--model", resolvedModel);
  }

  return _runStreamJson({ args, onChunk, onDone, onError, signal });
}

// ─────────────────────────────────────────────
// 공개 함수: resumeClaudeSession
// ─────────────────────────────────────────────

/**
 * 기존 Claude CLI 세션을 --resume으로 재개하여 메시지를 스트리밍으로 전송
 *
 * stderr에 세션 만료 패턴이 감지되면 onSessionExpired 콜백을 호출한다.
 *
 * @param options.claudeSessionId  Claude 세션 ID
 * @param options.message          전송할 사용자 메시지
 * @param options.model            Claude 모델 ID (선택)
 * @param options.onChunk          텍스트 청크 콜백
 * @param options.onDone           완료 콜백 (전체 텍스트, 세션 ID)
 * @param options.onError          오류 콜백
 * @param options.onSessionExpired 세션 만료 콜백
 * @param options.signal           AbortSignal
 */
export async function resumeClaudeSession(options: {
  claudeSessionId: string;
  message: string;
  model?: string;
  onChunk: (text: string) => void;
  onDone: (fullText: string, sessionId: string) => void;
  onError: (err: Error) => void;
  onSessionExpired: () => void;
  signal?: AbortSignal;
}): Promise<void> {
  const {
    claudeSessionId,
    message,
    model,
    onChunk,
    onDone,
    onError,
    onSessionExpired,
    signal,
  } = options;

  const args: string[] = [
    "--output-format",
    "stream-json",
    "--verbose",
    "--resume",
    claudeSessionId,
    "-p",
    message,
  ];

  const resolvedModel = model ?? process.env.CLAUDE_MODEL;
  if (resolvedModel) {
    args.push("--model", resolvedModel);
  }

  return _runStreamJson({
    args,
    onChunk,
    onDone,
    onError: (err) => {
      // 오류 메시지에서 세션 만료 여부를 한 번 더 확인
      if (isSessionExpiredError(err.message)) {
        onSessionExpired();
      } else {
        onError(err);
      }
    },
    onSessionExpiredFromStderr: onSessionExpired,
    signal,
  });
}

// ─────────────────────────────────────────────
// 내부 함수: _runStreamJson
// ─────────────────────────────────────────────

/**
 * --output-format stream-json 방식으로 Claude CLI를 실행하는 내부 공통 함수
 *
 * stdout JSONL 파싱:
 * - type==="assistant" && subtype==="text"  → onChunk(text)
 * - type==="result"                          → onDone(result, session_id)
 *
 * stderr 세션 만료 패턴 감지 시 onSessionExpiredFromStderr 호출
 */
function _runStreamJson(params: {
  args: string[];
  onChunk: (text: string) => void;
  onDone: (fullText: string, sessionId: string) => void;
  onError: (err: Error) => void;
  onSessionExpiredFromStderr?: () => void;
  signal?: AbortSignal;
}): Promise<void> {
  const {
    args,
    onChunk,
    onDone,
    onError,
    onSessionExpiredFromStderr,
    signal,
  } = params;

  return new Promise<void>((resolve) => {
    let fullText = "";
    let sessionId = "";
    let stderrBuf = "";
    let settled = false;
    let lineBuffer = "";

    const proc = spawn("claude", args, { env: process.env });

    function settle(fn: () => void) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      killProc(proc);
      fn();
      resolve();
    }

    const timer = setTimeout(() => {
      settle(() => onError(new Error("Claude CLI 타임아웃: 제한 시간 초과")));
    }, CLAUDE_TIMEOUT_MS);

    // 클라이언트 연결 끊김 시 프로세스 종료
    signal?.addEventListener(
      "abort",
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          killProc(proc);
          resolve();
        }
      },
      { once: true }
    );

    proc.stdout.on("data", (data: Buffer) => {
      if (settled) return;

      lineBuffer += data.toString();
      const lines = lineBuffer.split("\n");
      // 마지막 줄은 아직 완성되지 않았을 수 있으므로 버퍼에 유지
      lineBuffer = lines.pop() ?? "";

      for (const line of lines) {
        const parsed = parseStreamJsonLine(line);
        if (!parsed) continue;

        if (parsed.type === "assistant") {
          const assistantLine = parsed as StreamJsonAssistantLine;
          const content = assistantLine.message?.content ?? [];
          for (const block of content) {
            if (block.type === "text" && block.text) {
              fullText += block.text;
              onChunk(block.text);
            }
          }
        } else if (parsed.type === "result") {
          const resultLine = parsed as StreamJsonResultLine;
          sessionId = resultLine.session_id ?? "";
          // result 라인의 result 필드가 있으면 fullText로 덮어쓰기 (더 신뢰성 높음)
          if (resultLine.result) {
            fullText = resultLine.result;
          }
        }
      }
    });

    proc.stderr.on("data", (data: Buffer) => {
      const chunk = data.toString();
      stderrBuf += chunk;
      console.error("[claude] stderr:", chunk);

      // 세션 만료 즉시 감지 → 조기 종료
      if (onSessionExpiredFromStderr && isSessionExpiredError(stderrBuf)) {
        settle(() => onSessionExpiredFromStderr());
      }
    });

    proc.on("close", (code: number | null) => {
      if (settled) return;

      // 남은 lineBuffer 처리
      if (lineBuffer.trim()) {
        const parsed = parseStreamJsonLine(lineBuffer);
        if (parsed?.type === "result") {
          const resultLine = parsed as StreamJsonResultLine;
          sessionId = resultLine.session_id ?? sessionId;
          if (resultLine.result) fullText = resultLine.result;
        }
      }

      if (code === 0) {
        settle(() => onDone(fullText.trim(), sessionId));
      } else {
        // stderr에 세션 만료 패턴이 있으면 만료 콜백 우선
        if (onSessionExpiredFromStderr && isSessionExpiredError(stderrBuf)) {
          settle(() => onSessionExpiredFromStderr!());
        } else {
          const errMsg =
            stderrBuf.trim() || `Claude CLI 종료 코드: ${code ?? "unknown"}`;
          settle(() => onError(new Error(`Claude CLI 오류: ${errMsg}`)));
        }
      }
    });

    proc.on("error", (err: Error) => {
      settle(() => onError(new Error(`Claude CLI 실행 실패: ${err.message}`)));
    });
  });
}

// ─────────────────────────────────────────────
// 공개 함수: askClaude
// ─────────────────────────────────────────────

/**
 * Claude CLI를 호출하여 단일 응답을 반환 (스트리밍 없음)
 *
 * 내부적으로 `claude --print --system-prompt <system> -p <message>` 실행
 * timeout 초과 시 Error("타임아웃") throw
 *
 * @param systemPrompt  시스템 프롬프트
 * @param userMessage   사용자 입력 메시지
 * @param model         사용할 Claude 모델 ID (선택)
 * @returns             Claude 응답 전체 텍스트
 */
export async function askClaude(
  systemPrompt: string,
  userMessage: string,
  model?: string
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const args: string[] = ["--print"];

    if (systemPrompt.trim().length > 0) {
      args.push("--system-prompt", systemPrompt);
    }

    args.push("-p", userMessage);

    const resolvedModel = model ?? process.env.CLAUDE_MODEL;
    if (resolvedModel) {
      args.push("--model", resolvedModel);
    }

    let stdout = "";
    let stderr = "";
    let settled = false;

    const proc = spawn("claude", args, { env: process.env });

    function killAndSettle(fn: () => void) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      killProc(proc);
      fn();
    }

    const timer = setTimeout(() => {
      killAndSettle(() => reject(new Error("Claude CLI 타임아웃: 제한 시간 초과")));
    }, CLAUDE_TIMEOUT_MS);

    proc.stdout.on("data", (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on("data", (data: Buffer) => {
      stderr += data.toString();
    });

    proc.on("close", (code: number | null) => {
      if (settled) return;
      killAndSettle(() => {
        if (code === 0) {
          resolve(stdout.trim());
        } else {
          const errMsg =
            stderr.trim() || `Claude CLI 종료 코드: ${code ?? "unknown"}`;
          reject(new Error(`Claude CLI 오류: ${errMsg}`));
        }
      });
    });

    proc.on("error", (err: Error) => {
      killAndSettle(() =>
        reject(new Error(`Claude CLI 실행 실패: ${err.message}`))
      );
    });
  });
}

// ─────────────────────────────────────────────
// @deprecated: streamClaude — 하위 호환용 유지
// ─────────────────────────────────────────────

/**
 * @deprecated 신규 코드는 createClaudeSession / resumeClaudeSession을 사용하세요.
 * 매 요청마다 전체 대화 이력을 재전송하는 방식으로 비효율적입니다.
 */
export async function streamClaude(options: ClaudeStreamOptions): Promise<void> {
  const { systemPrompt, messages, model, onChunk, onDone, onError, signal } = options;

  // 마지막 사용자 메시지를 -p 인자로, 이전 이력은 프롬프트 앞에 붙임
  const lastUserMsg = messages.findLast((m) => m.role === "user");
  const previousMessages = lastUserMsg
    ? messages.slice(0, messages.lastIndexOf(lastUserMsg))
    : messages;

  const contextPrefix =
    previousMessages.length > 0
      ? `[이전 대화]\n${previousMessages
          .map((m) => `${m.role === "user" ? "Human" : "Assistant"}: ${m.content}`)
          .join("\n\n")}\n\n[현재 메시지]\n`
      : "";

  const userMessage = contextPrefix + (lastUserMsg?.content ?? "");

  const args: string[] = ["--print"];

  if (systemPrompt.trim().length > 0) {
    args.push("--system-prompt", systemPrompt);
  }

  args.push("-p", userMessage);

  const resolvedModel = model ?? process.env.CLAUDE_MODEL;
  if (resolvedModel) {
    args.push("--model", resolvedModel);
  }

  return new Promise<void>((resolve) => {
    let fullText = "";
    let settled = false;

    const proc = spawn("claude", args, { env: process.env });

    function settle(fn: () => void) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      killProc(proc);
      fn();
      resolve();
    }

    const timer = setTimeout(() => {
      settle(() => onError(new Error("Claude CLI 타임아웃: 제한 시간 초과")));
    }, CLAUDE_TIMEOUT_MS);

    signal?.addEventListener(
      "abort",
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          killProc(proc);
          resolve();
        }
      },
      { once: true }
    );

    proc.stdout.on("data", (data: Buffer) => {
      const chunk = data.toString();
      fullText += chunk;
      onChunk(chunk);
    });

    proc.stderr.on("data", (data: Buffer) => {
      console.error("[claude] stderr:", data.toString());
    });

    proc.on("close", (code: number | null) => {
      if (code === 0) {
        settle(() => onDone(fullText.trim()));
      } else {
        settle(() => onError(new Error(`Claude CLI 종료 코드: ${code ?? "unknown"}`)));
      }
    });

    proc.on("error", (err: Error) => {
      settle(() => onError(new Error(`Claude CLI 실행 실패: ${err.message}`)));
    });
  });
}
