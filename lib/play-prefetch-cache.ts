// 스토리 플레이 선택지 프리페치 캐시
// 서버 메모리에 저장 (재시작 시 초기화됨)
// prefetchId → { choice → Promise<rawReply> }

type PrefetchEntry = {
  promises: Map<string, Promise<string>>;
  createdAt: number;
};

const prefetchCache = new Map<string, PrefetchEntry>();
const timerMap = new Map<string, ReturnType<typeof setTimeout>>();
const TTL_MS = 10 * 60 * 1000; // 10분
const MAX_SIZE = 100; // 동시 최대 프리페치 항목 수

/** 단일 항목 제거 (타이머 포함) */
function evict(key: string): void {
  const timer = timerMap.get(key);
  if (timer !== undefined) {
    clearTimeout(timer);
    timerMap.delete(key);
  }
  prefetchCache.delete(key);
}

/** TTL 만료 항목 정리 + MAX_SIZE 초과 시 가장 오래된 항목 제거 */
function cleanup(): void {
  const now = Date.now();

  // TTL 만료 정리
  const expiredKeys: string[] = [];
  prefetchCache.forEach((entry, key) => {
    if (now - entry.createdAt > TTL_MS) expiredKeys.push(key);
  });
  expiredKeys.forEach((key) => evict(key));

  // 크기 제한: 오래된 순으로 제거
  if (prefetchCache.size >= MAX_SIZE) {
    let oldest: string | null = null;
    let oldestTime = Infinity;
    prefetchCache.forEach((entry, key) => {
      if (entry.createdAt < oldestTime) {
        oldestTime = entry.createdAt;
        oldest = key;
      }
    });
    if (oldest) evict(oldest);
  }
}

/** 프리페치 항목 등록 */
export function setPrefetchEntry(
  prefetchId: string,
  promises: Map<string, Promise<string>>
): void {
  cleanup();
  // 같은 key로 재등록 시 기존 타이머 제거 (중복 실행 방지)
  const existing = timerMap.get(prefetchId);
  if (existing !== undefined) clearTimeout(existing);

  prefetchCache.set(prefetchId, { promises, createdAt: Date.now() });
  const timer = setTimeout(() => {
    prefetchCache.delete(prefetchId);
    timerMap.delete(prefetchId);
  }, TTL_MS);
  timerMap.set(prefetchId, timer);
}

/** 특정 선택지의 Promise 조회 */
export function getPrefetchPromise(
  prefetchId: string,
  choice: string
): Promise<string> | null {
  const entry = prefetchCache.get(prefetchId);
  if (!entry) return null;
  return entry.promises.get(choice) ?? null;
}

/** 프리페치 항목 삭제 */
export function deletePrefetchEntry(prefetchId: string): void {
  const timer = timerMap.get(prefetchId);
  if (timer !== undefined) {
    clearTimeout(timer);
    timerMap.delete(prefetchId);
  }
  prefetchCache.delete(prefetchId);
}
