import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
export const runtime = "nodejs";

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

// 편지 저장: 단어 id, 사진(data URL 또는 아카이브 사진 경로), 받는 사람·메시지·보낸 사람, 시각·장소
export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !(process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID))
    return Response.json({ error: "공유 저장소가 아직 연결되지 않았어요. 카드 이미지 저장을 이용하세요." }, { status: 503 });
  try {
    const raw = await request.text();
    if (raw.length > 1_800_000) return Response.json({ error: "사진 용량이 너무 커요." }, { status: 413 });
    const p = JSON.parse(raw);
    const word = clip(p.word, 20);
    const image = typeof p.image === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.image) ? p.image : "";
    const src = typeof p.src === "string" && /^img\/\d+\.jpg$/.test(p.src) ? p.src : "";
    if (!/^[a-z]{2}-\d{3}$/.test(word) || (!image && !src)) return Response.json({ error: "카드 형식을 확인하세요." }, { status: 400 });
    const id = randomUUID();
    const data = { word, image, src, to: clip(p.to, 40), from: clip(p.from, 40), msg: clip(p.msg, 600), when: clip(p.when, 20), place: clip(p.place, 60), created: Date.now() };
    await put("letters/" + id + ".json", JSON.stringify(data), { access: "private", contentType: "application/json" });
    return Response.json({ id });
  } catch {
    return Response.json({ error: "편지를 저장하지 못했어요. 다시 시도하거나 이미지로 저장하세요." }, { status: 500 });
  }
}
