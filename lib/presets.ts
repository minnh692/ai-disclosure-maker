import { CHECKLIST, type ItemId } from "./checklist";

// 과목별 체크 조합만 브라우저(localStorage)에 저장한다. 대화는 저장하지 않는다.
const KEY = "aidm:presets:v1";
const VALID = new Set<string>(CHECKLIST.map((i) => i.id));

type Presets = Record<string, ItemId[]>;

function normalize(course: string) {
  return course.trim().replace(/\s+/g, " ").toLowerCase();
}

function readAll(): Presets {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Presets) : {};
  } catch {
    return {};
  }
}

export function loadPreset(course: string): ItemId[] | null {
  const key = normalize(course);
  if (!key) return null;
  const ids = readAll()[key];
  if (!Array.isArray(ids)) return null;
  return ids.filter((id) => VALID.has(id));
}

export function savePreset(course: string, ids: ItemId[]): boolean {
  const key = normalize(course);
  if (!key) return false;
  try {
    const all = readAll();
    all[key] = ids;
    window.localStorage.setItem(KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
