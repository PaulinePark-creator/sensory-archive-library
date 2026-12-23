"use client";
import {useEffect,useState} from "react";
type Spec={image:string;author:string;license:string;url:string;id?:string};
type Word={id:string;word:string;reading:string;description:string;specimens:Spec[]};
function encode(value:unknown){const bytes=new TextEncoder().encode(JSON.stringify(value));let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function decode(s:string){return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))))}
export default function CardViewer({word,spec,uploaded=false,onClose,initialLetter}:{word:Word;spec:Spec;uploaded?:boolean;onClose?:()=>void;initialLetter?:{to:string;message:string}}){
 const [received,setReceived]=useState(!!initialLetter),[writing,setWriting]=useState(false),[to,setTo]=useState(initialLetter?.to||""),[message,setMessage]=useState(initialLetter?.message||""),[link,setLink]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{if(!location.hash.startsWith("#letter=")&&!location.hash.startsWith("#card="))return;try{const p=decode(location.hash.slice(location.hash.startsWith("#letter=")?8:6));setReceived(true);setTo(typeof p.to==="string"?p.to.slice(0,100):"");setMessage(typeof p.message==="string"?p.message.slice(0,1000):"");}catch{}},[]);
 async function makeLink(){
  const url=new URL(location.href);url.hash="";url.search="";
  if(uploaded){
   const response=await fetch("/api/letters",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:word.id,image:spec.image,to,message})});
   const result=await response.json();
   if(!response.ok) throw new Error(result.error||"링크를 만들지 못했어요.");
   url.pathname="/s/"+result.id;
  }else{url.pathname="/library/"+word.id;url.searchParams.set("specimen",spec.id||"");if(to||message) url.hash="letter="+encode({to,message})}
  setLink(url.toString());return url.toString();
 }
 async function create(){try{setNotice("");await makeLink()}catch(e){setNotice(e instanceof Error?e.message:"링크를 만들지 못했어요.")}}
 async function saveImage(){try{const im=new Image();im.src=spec.image;await im.decode();const cv=document.createElement("canvas");cv.width=1080;cv.height=1350;const ctx=cv.getContext("2d")!;const scale=Math.max(cv.width/im.width,cv.height/im.height);ctx.drawImage(im,(cv.width-im.width*scale)/2,(cv.height-im.height*scale)/2,im.width*scale,im.height*scale);ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle="white";ctx.textAlign="center";ctx.font="90px sans-serif";ctx.shadowColor="#333";ctx.shadowBlur=8;ctx.fillText(word.word,540,660,960);ctx.font="30px sans-serif";ctx.fillText(word.reading,540,720,960);const a=document.createElement("a");a.download="sensory-"+word.id+".png";a.href=cv.toDataURL("image/png");a.click();setNotice("카드 이미지를 저장했어요.")}catch{setNotice("이미지를 저장하지 못했어요.")}}
 async function share(){try{const url=link||await makeLink();if(navigator.share)await navigator.share({title:word.word+" · Sensory Archive",url});else{await navigator.clipboard.writeText(url);setNotice("링크를 복사했어요.")}}catch(e){if(!(e instanceof Error&&e.name==="AbortError"))setNotice("아래 링크를 복사해 보내세요.")}}
 async function copy(){try{await navigator.clipboard.writeText(link||await makeLink());setNotice("링크를 복사했어요.")}catch{setNotice("링크를 선택해 복사하세요.")}}
 return <div className="sa-viewer"><div className="sa-viewer-image"><img src={spec.image} alt={word.word+" 표본"}/><div><strong>{word.word}</strong><span>{word.reading}</span></div></div>
 <p>{word.description}</p>{spec.url&&<small><a href={spec.url} target="_blank" rel="noreferrer">{spec.author} · {spec.license}</a></small>}
 {received&&<div className="sa-received"><small>A LETTER FOR YOU</small><p>{to&&"To. "+to}</p><p style={{whiteSpace:"pre-wrap"}}>{message}</p></div>}
 {!writing?<button className="sa-secondary" onClick={()=>setWriting(true)}>편지 쓰기 ↗</button>:<div className="sa-fields"><label>받는 사람<input value={to} maxLength={100} onChange={e=>{setTo(e.target.value);setLink("")}}/></label><label>메시지<textarea value={message} maxLength={1000} rows={4} onChange={e=>{setMessage(e.target.value);setLink("")}}/></label></div>}
 <div className="sa-actions"><button className="sa-primary" onClick={()=>void create()}>공유 링크 만들기 ↗</button>{onClose&&<button className="sa-secondary" onClick={onClose}>닫기</button>}</div>
 {link&&<div className="sa-fields"><p>링크를 받은 사람은 카드와 편지를 볼 수 있어요. 사진 카드로 공유됩니다.</p><input readOnly value={link} aria-label="공유 링크"/><div className="sa-actions"><button className="sa-primary" onClick={()=>void share()}>카톡·DM으로 보내기</button><button className="sa-secondary" onClick={()=>void copy()}>링크 복사</button></div></div>}
 <div className="sa-actions"><button className="sa-secondary" onClick={()=>void saveImage()}>카드 이미지 저장 ↓</button></div>
 {notice&&<p role="status">{notice}</p>}</div>
}
export {decode};
