import { get } from "@vercel/blob";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 편지 열기: 링크의 id로 저장된 편지를 돌려줌 (예전 /s/<id> 형식의 편지도 함께 읽음)
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  try {
    const r = await get("letters/" + id + ".json", { access: "private" });
    if (r?.statusCode !== 200) return Response.json({ error: "not found" }, { status: 404 });
    const d = await new Response(r.stream).json();
    // 예전 형식 {id, image, to, message} → 새 형식으로
    const word = d.word || d.id || "";
    return Response.json({ word, image: d.image || "", src: d.src || "", to: d.to || "", from: d.from || "", msg: d.msg ?? d.message ?? "", when: d.when || "", place: d.place || "" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "not found" }, { status: 404 });
  }
}
