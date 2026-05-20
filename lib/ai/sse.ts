// SSE 스트리밍 공통 유틸리티
// ReadableStream + TextEncoder + send() 패턴을 캡슐화

export type SSEController = {
  send: (data: object) => void;
  close: () => void;
  error: (message: string) => void;
  /** 클라이언트 연결 끊김 시 abort되는 시그널 */
  signal: AbortSignal;
};

export type SSEHandler = (ctrl: SSEController) => Promise<void>;

const SSE_HEADERS: HeadersInit = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};

/**
 * SSE ReadableStream Response 생성
 * handler에서 ctrl.send / ctrl.close / ctrl.error 를 사용해 이벤트를 전송
 * 클라이언트 연결이 끊기면 ctrl.signal이 abort되고 이후 send/close/error 호출은 무시됨
 */
export function createSSEStream(handler: SSEHandler): Response {
  const encoder = new TextEncoder();
  const abort = new AbortController();
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const ctrl: SSEController = {
        send: (data) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
          } catch {
            closed = true;
          }
        },
        close: () => {
          if (closed) return;
          closed = true;
          try { controller.close(); } catch { /* 이미 닫힘 */ }
        },
        error: (message) => {
          if (closed) return;
          closed = true;
          try {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: "error", message })}\n\n`)
            );
            controller.close();
          } catch { /* 이미 닫힘 */ }
        },
        signal: abort.signal,
      };
      await handler(ctrl);
    },
    cancel() {
      // 클라이언트가 연결을 끊었을 때 호출됨
      closed = true;
      abort.abort();
    },
  });
  return new Response(stream, { headers: SSE_HEADERS });
}
