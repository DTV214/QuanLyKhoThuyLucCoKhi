import { normText } from "@/lib/text";
import type { CatalogItem, CatalogOptions, Filters, SearchItem, SearchResult } from "./types";

/**
 * Bộ tìm kiếm chạy ngay trên máy người dùng (không gọi mạng). Không phụ thuộc React.
 * - MỌI từ đã gõ đều phải khớp.
 * - Không dấu; "Φ 8", "phi 8", "phi8" là một.
 * - Chỉ đoán lỗi gõ khi KHÔNG có kết quả nào, và KHÔNG BAO GIỜ đoán số / kích cỡ
 *   (gõ phi8 không ra phi6, gõ 316 không ra 304).
 */

/** Chuẩn hoá chữ, gộp "phi 8" thành "phi8" */
export const canon = (s: string) => normText(s).replace(/\bphi\s+(?=\d)/g, "phi").replace(/\s+/g, " ");

type Entry = {
  item: CatalogItem;
  sku: string;
  part: string;
  name: string;
  text: string;
  connA: string;
  connB: string;
  media: string[];
  codes: string[];
  words: Set<string> | null;
};

export type CatalogIndex = {
  entries: Entry[];
  byId: Map<string, Entry>;
  /** mọi từ có trong danh sách (chỉ tính khi cần đoán lỗi gõ) */
  vocabulary: string[] | null;
};

function toEntry(item: CatalogItem): Entry {
  const noSpace = (s: string | null) => canon(s ?? "").replace(/ /g, "");
  return {
    item,
    sku: canon(item.sku),
    part: canon(item.partNumber ?? ""),
    name: canon(item.name),
    text: canon(item.text),
    connA: noSpace(item.connectionA),
    connB: noSpace(item.connectionB),
    media: item.media.map(canon),
    codes: item.locations.map((l) => canon(l.code)),
    words: null,
  };
}

const collator = new Intl.Collator("vi", { numeric: true });

export function buildIndex(items: CatalogItem[]): CatalogIndex {
  return finish(new Map(items.map((i) => [i.id, toEntry(i)])));
}

/** Thay các mặt hàng vừa đổi. Mã có trong `ids` mà không có trong `items` = đã ngừng bán → bỏ ra. */
export function mergeIndex(index: CatalogIndex, ids: string[], items: CatalogItem[]): CatalogIndex {
  const byId = new Map(index.byId);
  for (const id of ids) byId.delete(id);
  for (const i of items) byId.set(i.id, toEntry(i));
  return finish(byId);
}

function finish(byId: Map<string, Entry>): CatalogIndex {
  const entries = [...byId.values()].sort(
    (a, b) => collator.compare(a.item.name, b.item.name) || (a.item.id < b.item.id ? -1 : 1),
  );
  return { entries, byId, vocabulary: null };
}

// ---------- So khớp một từ ----------

const isWordChar = (c: string | undefined) => c !== undefined && /[a-z0-9]/.test(c);
const isDigit = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9";

type Token = { t: string; startsWord: boolean; startsNumber: boolean };

function toTokens(q: string): Token[] {
  return canon(q)
    .split(" ")
    .filter((t) => /[a-z0-9]/.test(t))
    .slice(0, 12)
    .map((t) => ({
      t,
      // chữ rất ngắn phải là đầu từ ("8" không khớp giữa "316l-08")
      startsWord: t.length <= 2,
      // "1/4" không khớp trong "11/4"; "316" không khớp trong "1316"
      startsNumber: /^\d/.test(t) && (t.length <= 3 || /[/.,]/.test(t)),
    }));
}

/** 0 = không khớp, 1 = giữa từ, 2 = đầu từ, 3 = trọn từ */
function matchLevel(hay: string, { t, startsWord, startsNumber }: Token): 0 | 1 | 2 | 3 {
  let best: 0 | 1 | 2 | 3 = 0;
  for (let at = hay.indexOf(t); at !== -1; at = hay.indexOf(t, at + 1)) {
    const before = hay[at - 1];
    const wordStart = !isWordChar(before);
    if (startsWord && !wordStart) continue;
    if (startsNumber && isDigit(before)) continue;
    if (!wordStart) {
      if (best < 1) best = 1;
      continue;
    }
    if (!isWordChar(hay[at + t.length])) return 3;
    best = 2;
  }
  return best;
}

/** Điểm của một từ trong một mặt hàng (0 = không khớp ở đâu cả) */
function scoreToken(e: Entry, codes: string[], token: Token): number {
  if (e.sku === token.t || (e.part && e.part === token.t)) return 120;
  const code = Math.max(matchLevel(e.sku, token), e.part ? matchLevel(e.part, token) : 0);
  const name = matchLevel(e.name, token);
  let place = 0;
  for (const c of codes) place = Math.max(place, matchLevel(c, token));
  const text = matchLevel(e.text, token);
  return Math.max(code && 30 + code * 10, name && 24 + name * 10, place && 16 + place * 8, text && 4 + text * 6);
}

// ---------- Đoán lỗi gõ (chỉ khi không có kết quả) ----------

/** Khoảng cách sửa chữ (thêm, bớt, đổi, đảo 2 chữ liền nhau), dừng sớm khi vượt max */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row.push(v);
      if (v < min) min = v;
    }
    if (min > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

const wordsOf = (e: Entry) => (e.words ??= new Set(`${e.name} ${e.text}`.split(/[^a-z0-9]+/).filter((w) => /^[a-z]{3,}$/.test(w))));

function vocabularyOf(index: CatalogIndex) {
  if (!index.vocabulary) {
    const all = new Set<string>();
    for (const e of index.entries) for (const w of wordsOf(e)) all.add(w);
    index.vocabulary = [...all];
  }
  return index.vocabulary;
}

function fuzzyMatches(index: CatalogIndex, tokens: Token[]): Map<Entry, number> {
  const out = new Map<Entry, number>();
  // Chỉ từ toàn chữ cái và ≥ 3 ký tự mới được đoán; số và kích cỡ phải khớp đúng
  const similar = tokens.map(({ t }) => {
    if (!/^[a-z]{3,}$/.test(t)) return null;
    const max = t.length >= 7 ? 2 : 1;
    return new Set(vocabularyOf(index).filter((w) => editDistance(t, w, max) <= max));
  });
  if (!similar.some((s) => s?.size)) return out;

  for (const e of index.entries) {
    let score = 0;
    let exactWords = 0;
    let shortGuess = false;
    const ok = tokens.every((token, i) => {
      const exact = scoreToken(e, e.codes, token);
      if (exact) {
        score += exact;
        if (/^[a-z]{2,}$/.test(token.t)) exactWords++;
        return true;
      }
      const guesses = similar[i];
      if (!guesses) return false;
      for (const w of wordsOf(e)) {
        if (guesses.has(w)) {
          if (token.t.length === 3) shortGuess = true;
          score += 10;
          return true;
        }
      }
      return false;
    });
    // Từ 3 chữ quá dễ đoán nhầm (van / ban / han) → phải có thêm một từ khớp đúng
    if (ok && (!shortGuess || exactWords > 0)) out.set(e, score);
  }
  return out;
}

// ---------- Tìm + lọc ----------

export function searchCatalog(index: CatalogIndex, options: CatalogOptions, f: Filters, limit: number): SearchResult {
  const tokens = toTokens(f.q ?? "");
  const query = canon(f.q ?? "");
  // Gõ toàn dấu câu ("///") → không coi là "xem tất cả"
  if (query && tokens.length === 0) return { items: [], total: 0, approximate: false };

  let matched: Map<Entry, number> | null = null;
  let approximate = false;
  if (tokens.length) {
    matched = new Map();
    for (const e of index.entries) {
      const codes = f.kho ? e.item.locations.flatMap((l, i) => (l.warehouseId === f.kho ? [e.codes[i]] : [])) : e.codes;
      let score = 0;
      for (const token of tokens) {
        const s = scoreToken(e, codes, token);
        if (!s) {
          score = 0;
          break;
        }
        score += s;
      }
      if (!score) continue;
      if (e.sku === query || e.part === query) score += 500;
      else if (tokens.length > 1 && e.name.includes(query)) score += 60;
      matched.set(e, score);
    }
    if (matched.size === 0) {
      matched = fuzzyMatches(index, tokens);
      approximate = matched.size > 0;
    }
  }

  const categoryIds = f.loai ? new Set([f.loai, ...options.categories.filter((c) => c.parentId === f.loai).map((c) => c.id)]) : null;
  const media = f.moichat ? canon(f.moichat) : null;
  const conn = f.daunoi ? canon(f.daunoi).replace(/ /g, "") : null;
  const temp = f.nhietdo !== undefined ? Number(f.nhietdo) : null;

  const hits: { e: Entry; score: number; total: number }[] = [];
  for (const e of index.entries) {
    const score = matched ? matched.get(e) : 0;
    if (score === undefined) continue;
    const p = e.item;
    if (f.kho && !p.warehouseIds.includes(f.kho)) continue;
    if (categoryIds && !categoryIds.has(p.categoryId)) continue;
    if (f.hang && p.brandId !== f.hang) continue;
    if (f.vatlieu && p.materialId !== f.vatlieu) continue;
    if (f.xuatxu && p.countryId !== f.xuatxu) continue;
    if (media && !e.media.some((m) => m.includes(media))) continue;
    if (temp !== null && !((p.tempMin ?? -273) <= temp && p.tempMax !== null && p.tempMax >= temp)) continue;
    if (conn && !e.connA.includes(conn) && !e.connB.includes(conn)) continue;
    if (f.chuaanh && p.imageUrl) continue;
    const total = f.kho ? round(p.locations.reduce((a, l) => (l.warehouseId === f.kho ? a + l.quantity : a), 0)) : p.total;
    if (f.saphet && !(p.minStock > 0 && total <= p.minStock)) continue;
    if (f.conhang && total <= 0) continue;
    hits.push({ e, score, total });
  }
  if (matched) hits.sort((a, b) => b.score - a.score); // sort giữ nguyên thứ tự tên khi bằng điểm

  return {
    items: hits.slice(0, limit).map(({ e, total }) => toSearchItem(e.item, options, f.kho, total)),
    total: hits.length,
    approximate,
  };
}

/** Cộng số lẻ (mét) không bị 0,30000000000000004 */
const round = (n: number) => Math.round(n * 1000) / 1000;

export function toSearchItem(p: CatalogItem, o: CatalogOptions, warehouseId?: string, total = p.total): SearchItem {
  const name = (list: { id: string; name: string }[], id: string | null) => (id ? (list.find((x) => x.id === id)?.name ?? null) : null);
  const unit = o.units.find((u) => u.id === p.unitId);
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    imageUrl: p.imageUrl,
    unitName: unit?.name ?? "",
    allowDecimal: unit?.allowDecimal ?? false,
    totalQuantity: total,
    locations: p.locations.filter((l) => !warehouseId || l.warehouseId === warehouseId),
    minStock: p.minStock,
    categoryName: name(o.categories, p.categoryId) ?? "",
    brandName: name(o.brands, p.brandId),
    materialName: name(o.materials, p.materialId),
    countryName: name(o.countries, p.countryId),
    connectionA: p.connectionA,
    connectionB: p.connectionB,
    tempMin: p.tempMin,
    tempMax: p.tempMax,
  };
}
