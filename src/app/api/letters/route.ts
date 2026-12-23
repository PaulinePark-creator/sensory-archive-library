import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
export const runtime = "nodejs";
export async function POST(request: Request) {
 if (!process.env.BLOB_READ_WRITE_TOKEN && !(process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID))
  return Response.json({error:"공유 저장소가 아직 연결되지 않았어요. 카드 이미지 저장을 이용하세요."},{status:503});
 try {
  const raw=await request.text();
  if(raw.length>1800000) return Response.json({error:"사진 용량이 너무 커요."},{status:413});
  const p=JSON.parse(raw);
  if(typeof p.id!=="string" || typeof p.image!=="string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.image))
   return Response.json({error:"카드 형식을 확인하세요."},{status:400});
  const id=randomUUID();
  const data={id:p.id.slice(0,40),image:p.image,to:typeof p.to==="string"?p.to.slice(0,100):"",message:typeof p.message==="string"?p.message.slice(0,1000):""};
  await put("letters/"+id+".json",JSON.stringify(data),{access:"private",contentType:"application/json"});
  return Response.json({id});
 } catch {return Response.json({error:"공유 카드를 저장하지 못했어요. 다시 시도하거나 이미지로 저장하세요."},{status:500})}
}
