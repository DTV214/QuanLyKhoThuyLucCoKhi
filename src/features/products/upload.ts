import type { ProductImage } from "./schemas";

/** Tải ảnh từ trình duyệt thẳng lên Cloudinary (máy chủ chỉ cấp chữ ký, không chuyển file) */

const MAX_SIDE = 1600; // ảnh điện thoại 4000px → thu còn 1600px trước khi tải (nhanh hơn nhiều trên 4G)
const MAX_BYTES = 15 * 1024 * 1024;

/** Thu nhỏ ảnh trong trình duyệt → JPEG ~85% */
async function downscale(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const webSafe = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
  // Ảnh nhỏ, đúng định dạng → giữ nguyên; còn lại (kể cả HEIC của iPhone) → chuyển JPEG
  if (scale === 1 && webSafe && file.size < 1.5 * 1024 * 1024) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#fff"; // JPEG không có nền trong suốt → nền trắng, không thành đen
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
}

async function uploadOne(file: File): Promise<ProductImage> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name}: không phải ảnh`);
  if (file.size > MAX_BYTES) throw new Error(`${file.name}: ảnh quá lớn (tối đa 15MB)`);

  const sigRes = await fetch("/api/upload/signature", { method: "POST" });
  const sig = await sigRes.json().catch(() => ({}));
  if (!sigRes.ok) throw new Error(sig.error ?? "Không lấy được quyền tải ảnh");

  const body = new FormData();
  body.append("file", await downscale(file));
  body.append("api_key", sig.apiKey);
  body.append("timestamp", String(sig.timestamp));
  body.append("signature", sig.signature);
  body.append("folder", sig.folder);
  body.append("allowed_formats", sig.allowed_formats);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("[upload]", json?.error?.message);
    throw new Error(`${file.name}: tải ảnh thất bại, vui lòng thử lại`);
  }
  return { url: json.secure_url as string, publicId: json.public_id as string };
}

/** Tải lần lượt từng ảnh. Ảnh nào lỗi thì báo riêng, các ảnh khác vẫn tiếp tục. */
export async function uploadImages(
  files: File[],
  on: { done: (img: ProductImage) => void; error: (message: string) => void; settled?: () => void },
) {
  for (const file of files) {
    try {
      on.done(await uploadOne(file));
    } catch (e) {
      on.error(e instanceof TypeError ? "Mất kết nối mạng, chưa tải được ảnh" : e instanceof Error ? e.message : "Tải ảnh thất bại");
    }
    on.settled?.();
  }
}
