import "server-only";

const CHUNK = 256 * 1024;

/**
 * Trả dữ liệu lớn theo từng phần (streaming).
 * Vercel giới hạn 4,5 MB nếu trả nguyên khối, nhưng không giới hạn kiểu này.
 */
export function streamResponse(bytes: Uint8Array, headers: Record<string, string>) {
  let sent = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(sent, sent + CHUNK));
      sent += CHUNK;
    },
  });
  return new Response(stream, { headers });
}
