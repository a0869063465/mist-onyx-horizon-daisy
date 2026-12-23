import { createFileRoute } from "@tanstack/react-router";

/** Cửa riêng cho APK Godot (xem `docs/godot-may-chu.md`). Không có trang, web không gọi. */
const run = async ({ request, params }: { request: Request; params: { _splat?: string } }) => {
  const { apkRequest } = await import("@/lib/apk/http.server");
  return apkRequest(request, params._splat ?? "");
};

export const Route = createFileRoute("/api/apk/$")({
  server: { handlers: { GET: run, POST: run } },
});
