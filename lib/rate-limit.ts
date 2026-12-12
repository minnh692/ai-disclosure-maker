// IP당 하루 생성 횟수 제한 (메모리 기반).
// 서버리스 인스턴스끼리는 공유되지 않으므로 대략적인 제한이다. 실제 지출 상한은
// Anthropic 콘솔의 월 지출 한도로 건다.

const DAY_MS = 24 * 60 * 60 * 1000;
const LIMIT = Number(process.env.DAILY_LIMIT_PER_IP) || 20;

const hits = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(ip: string): { ok: boolean; limit: number } {
  const now = Date.now();

  if (hits.size > 10_000) {
    for (const [key, v] of hits) if (v.resetAt <= now) hits.delete(key);
  }

  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + DAY_MS });
    return { ok: true, limit: LIMIT };
  }
  if (entry.count >= LIMIT) return { ok: false, limit: LIMIT };
  entry.count += 1;
  return { ok: true, limit: LIMIT };
}
