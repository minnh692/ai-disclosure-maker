// 브라우저에서 이메일과 전화번호를 가린 뒤에 서버로 보낸다.

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// 휴대폰(010-1234-5678, 01012345678), 지역번호(02-123-4567, 031-1234-5678)
const PHONE = /(?<!\d)(?:01[016789]|0(?:2|[3-6][1-5]|70))[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g;

export function redact(text: string): { text: string; count: number } {
  let count = 0;
  const out = text
    .replace(EMAIL, () => {
      count += 1;
      return "[이메일 가림]";
    })
    .replace(PHONE, () => {
      count += 1;
      return "[전화번호 가림]";
    });
  return { text: out, count };
}
