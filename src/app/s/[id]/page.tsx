import {get} from "@vercel/blob";
import {notFound} from "next/navigation";
import cards from "@/data/cards.json";
import CardViewer from "@/components/CardViewer";
export const dynamic="force-dynamic";
export default async function SharedLetter({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) notFound();
 let data:{id:string;image:string;to:string;message:string}|null=null;
 try{
  const result=await get("letters/"+id+".json",{access:"private"});
  if(result?.statusCode===200) data=await new Response(result.stream).json();
 }catch{}
 const word=cards.find(c=>c.id===data?.id);
 if(!data||!word) notFound();
 return <main className="sa-section"><span className="sa-kicker">A LETTER FOR YOU</span><h1 className="sa-page-title">{word.word}</h1><div className="sa-capture"><CardViewer word={word} spec={{image:data.image,author:"개인 채집",license:"개인 기록",url:""}} uploaded initialLetter={{to:data.to,message:data.message}}/></div></main>;
}
