// Kiểm tra bộ tìm kiếm chạy trên máy (src/lib/catalog/engine.ts). Chạy: npm run test:search
// Không cần mạng, không đụng database. Có thể thêm đường dẫn file JSON của fn_catalog để đo tốc độ.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const dir = mkdtempSync(join(tmpdir(), "test-search-"));
for (const [src, out] of [["src/lib/text.ts", "text.mjs"], ["src/lib/catalog/engine.ts", "engine.mjs"]]) {
  const js = ts.transpileModule(readFileSync(src, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  writeFileSync(join(dir, out), js.replace('"@/lib/text"', '"./text.mjs"'));
}
const { buildIndex, mergeIndex, searchCatalog, canon } = await import(pathToFileURL(join(dir, "engine.mjs")).href);

const options = {
  categories: [
    { id: "van", code: "VALVE", name: "Van", parentId: null },
    { id: "vanbi", code: "BALL", name: "Van bi", parentId: "van" },
    { id: "fer", code: "FER", name: "Hạt bắp", parentId: null },
  ],
  brands: [], materials: [], countries: [],
  units: [{ id: "cai", code: "cai", name: "Cái", allowDecimal: false }, { id: "m", code: "m", name: "Mét", allowDecimal: true }],
  warehouses: [{ id: "K1", name: "Kho 1" }, { id: "K2", name: "Kho 2" }],
};
let n = 0;
const item = (sku, name, extra = {}) => ({
  id: `id-${++n}`, sku, name, partNumber: null, imageUrl: null, categoryId: "fer", brandId: null, materialId: null, countryId: null,
  unitId: "cai", connectionA: null, connectionB: null, tempMin: null, tempMax: null, media: [], minStock: 0, total: 0,
  locations: [], warehouseIds: [], text: canon(`${sku} ${name} ${extra.partNumber ?? ""}`), ...extra,
});
const loc = (code, quantity, warehouseId) => ({ id: code, code, quantity, warehouseId });

const items = [
  item("TD-V8", "Van một chiều nối nhanh Φ8–Φ8", {
    categoryId: "van", connectionA: "Φ8", connectionB: "Φ8", tempMin: -190, tempMax: 280, media: ["Axit", "Kiềm"], minStock: 5,
    total: 10, locations: [loc("K1-A-01-T2", 10, "K1")], warehouseIds: ["K1", "K2"],
  }),
  item("TD-V80", "Van một chiều Φ80", { categoryId: "van", connectionA: "Φ80" }),
  item("TD-V6", "Van một chiều nối nhanh Ø 6", { categoryId: "vanbi", connectionA: "Ø 6", imageUrl: "x" }),
  item("TD-FER-316", 'Hạt bắp inox 316 1/4"', { partNumber: "SS-403-1" }),
  item("TD-FER-304", 'Hạt bắp inox 304 1/4"', {}),
  item("TD-FER-316L", 'Hạt bắp inox 316L 11/4"', {}),
  item("TD-TUBE", "Ống dầu thuỷ lực", {
    unitId: "m", minStock: 1, total: 0.3, locations: [loc("K1-B-02-T1", 0.2, "K1"), loc("K2-C-01-T1", 0.1, "K2")], warehouseIds: ["K1", "K2"],
  }),
  item("TD-NUT", "Con tán đồng", {}),
];
const index = buildIndex(items);
const find = (q, f = {}) => searchCatalog(index, options, { q, ...f }, 100);
const skus = (r) => r.items.map((i) => i.sku);

let bad = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) bad++;
  console.log(ok ? "ĐÚNG" : "SAI ", name, ok ? "" : `→ ${JSON.stringify(actual)}, cần ${JSON.stringify(expected)}`);
}
const has = (r, sku) => skus(r).includes(sku);

console.log("--- Chữ và dấu");
check("gõ không dấu", skus(find("con tan dong")), ["TD-NUT"]);
check("gõ có dấu, chữ hoa", skus(find("CON TÁN")), ["TD-NUT"]);
check("không cần đúng thứ tự từ", skus(find("dong tan")), ["TD-NUT"]);
check("đ → d", skus(find("ong dau")), ["TD-TUBE"]);
check("mọi từ đều phải khớp", skus(find("con tan 316")), []);
check("ô trống = tất cả", find("").total, items.length);
check("chỉ gõ dấu câu = không có kết quả", find("///").total, 0);

console.log("--- Kích cỡ và số (không được đoán)");
for (const q of ["van phi8", "van phi 8", "van Φ8", "van Ø 8", "VAN PHI  8"]) check(`"${q}" → Φ8 đứng đầu`, skus(find(q))[0], "TD-V8");
check("phi8 không ra phi6", has(find("van phi8"), "TD-V6"), false);
check("cỡ ghi Ø 6 vẫn tìm bằng phi6", skus(find("phi6")), ["TD-V6"]);
check("phi9 không có → không đoán sang cỡ khác", find("van phi9").total, 0);
check("316 không ra 304", has(find("hat bap 316"), "TD-FER-304"), false);
check("317 không có → không đoán", find("hat bap 317").total, 0);
check("1/4 không khớp 11/4", has(find("hat bap 1/4"), "TD-FER-316L"), false);
check('gõ 1/4" có dấu nháy', find('316 1/4"').items[0]?.sku, "TD-FER-316");
check("số ngắn không khớp giữa số khác (04 ≠ 304)", find("04").total, 0);

console.log("--- Mã và vị trí");
check("đúng mã đứng đầu", skus(find("td-v8"))[0], "TD-V8");
check("mã của hãng", skus(find("ss-403-1")), ["TD-FER-316"]);
check("mã kệ", skus(find("k1-b-02")), ["TD-TUBE"]);
check("mã kệ kho khác không hiện khi lọc Kho 2", find("k1-b-02", { kho: "K2" }).total, 0);

console.log("--- Đoán lỗi gõ chữ");
const typo = find("ong thuy lucc");
check("gõ sai chữ vẫn gợi ý, có đánh dấu gần đúng", [skus(typo), typo.approximate], [["TD-TUBE"], true]);
check("hat pap 316 → hạt bắp 316, không ra 304", [has(find("hat pap 316"), "TD-FER-316"), has(find("hat pap 316"), "TD-FER-304")], [true, false]);
check("có kết quả đúng thì không đoán", find("con tan").approximate, false);
check("một từ 3 chữ sai hoàn toàn → không đoán bừa", find("zan").total, 0);
check("có kết quả nhưng bị bộ lọc loại → không đoán", find("con tan", { conhang: "1" }), { items: [], total: 0, approximate: false });

console.log("--- Bộ lọc");
check("loại cha gồm loại con", skus(find("", { loai: "van" })).sort(), ["TD-V6", "TD-V8", "TD-V80"]);
check("loại con", skus(find("", { loai: "vanbi" })), ["TD-V6"]);
check("nhiệt độ 250", skus(find("", { nhietdo: "250" })), ["TD-V8"]);
check("nhiệt độ 300", find("", { nhietdo: "300" }).total, 0);
check("môi chất", skus(find("", { moichat: "axit" })), ["TD-V8"]);
check("đầu nối có dấu cách", skus(find("", { daunoi: "phi 6" })), ["TD-V6"]);
check("còn hàng", skus(find("", { conhang: "1" })).sort(), ["TD-TUBE", "TD-V8"]);
check("sắp hết cả kho", skus(find("", { saphet: "1" })), ["TD-TUBE"]);
check("sắp hết ở Kho 2 (gồm hàng đã về 0)", skus(find("", { saphet: "1", kho: "K2" })).sort(), ["TD-TUBE", "TD-V8"]);
check("tồn chỉ tính kho đang lọc", find("ong dau", { kho: "K1" }).items[0].totalQuantity, 0.2);
check("chưa có ảnh", has(find("", { chuaanh: "1" }), "TD-V6"), false);
check("đơn vị số lẻ", find("ong dau").items[0].allowDecimal, true);

console.log("--- Cập nhật từng mặt hàng");
const renamed = { ...items[7], name: "Con tán inox", text: "td-nut con tan inox" };
const m1 = mergeIndex(index, [renamed.id], [renamed]);
check("đổi tên", skus(searchCatalog(m1, options, { q: "tan inox" }, 10)), ["TD-NUT"]);
check("tên cũ không còn", searchCatalog(m1, options, { q: "tan dong" }, 10).total, 0);
check("bản cũ không bị sửa", skus(searchCatalog(index, options, { q: "tan dong" }, 10)), ["TD-NUT"]);
check("ngừng bán thì biến mất", mergeIndex(index, [items[7].id], []).entries.length, items.length - 1);

const file = process.argv[2];
if (file) {
  console.log("--- Tốc độ");
  const data = JSON.parse(readFileSync(file, "utf8"));
  let t = performance.now();
  const big = buildIndex(data.items);
  console.log(`Chuẩn bị ${data.items.length} mặt hàng: ${(performance.now() - t).toFixed(0)} ms`);
  for (const q of ["van", "hat bap 316 1/4", "ong inox", "con tan parker", "hat bapp inoxx", "khongcogi"]) {
    const times = [];
    let r;
    for (let i = 0; i < 9; i++) {
      t = performance.now();
      r = searchCatalog(big, data.options, { q }, 30);
      times.push(performance.now() - t);
    }
    const sorted = [...times].sort((a, b) => a - b);
    console.log(`"${q}": lần đầu ${times[0].toFixed(1)} ms, giữa ${sorted[4].toFixed(1)} ms, ${r.total} kết quả${r.approximate ? " (gần đúng)" : ""}`);
    if (times[0] > 400) { bad++; console.log("SAI  quá chậm"); }
  }
}

rmSync(dir, { recursive: true, force: true });
console.log(bad ? `CÓ ${bad} LỖI` : "TẤT CẢ ĐÚNG");
process.exit(bad ? 1 : 0);
