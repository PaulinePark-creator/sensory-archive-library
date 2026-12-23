"use client";
import {useEffect,useState} from "react";
type Spec={image:string;author:string;license:string;url:string;id?:string};
type Word={id:string;word:string;reading:string;description:string;specimens:Spec[]};
function encode(value:unknown){const bytes=new TextEncoder().encode(JSON.stringify(value));let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function decode(s:string){return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))))}
export default function CardViewer({word,spec,uploaded=false,onClose}:{word:Word;spec:Spec;uploaded?:boolean;onClose?:()=>void}){
 const [received,setReceived]=useState(false),[writing,setWriting]=useState(false),[to,setTo]=useState(""),[message,setMessage]=useState(""),[link,setLink]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{if(!location.hash.startsWith("#letter=")&&!location.hash.startsWith("#card="))return;try{const p=decode(location.hash.slice(location.hash.startsWith("#letter=")?8:6));setReceived(true);setTo(typeof p.to==="string"?p.to.slice(0,100):"");setMessage(typeof p.message==="string"?p.message.slice(0,1000):"");}catch{}},[]);
 async function makeLink(){
  const url=new URL(location.href);url.hash="";
  if(uploaded){
   const im=new Image();im.src=spec.image;await im.decode();
   const cv=document.createElement("canvas");const scale=Math.min(1,480/Math.max(im.width,im.height));cv.width=Math.round(im.width*scale);cv.height=Math.round(im.height*scale);cv.getContext("2d")!.drawImage(im,0,0,cv.width,cv.height);
   url.pathname="/capture";url.hash="card="+encode({id:word.id,image:cv.toDataURL("image/jpeg",.55),to,message});
  }else{url.pathname="/library/"+word.id;url.searchParams.set("specimen",spec.id||"");url.hash="letter="+encode({to,message})}
  setLink(url.toString());return url.toString();
 }
 async function share(){try{const url=link||await makeLink();if(navigator.share)await navigator.share({title:word.word+" · Sensory Archive",url});else{await navigator.clipboard.writeText(url);setNotice("링크를 복사했어요.")}}catch(e){if(!(e instanceof Error&&e.name==="AbortError"))setNotice("아래 링크를 복사해 보내세요.")}}
 async function copy(){try{await navigator.clipboard.writeText(link||await makeLink());setNotice("링크를 복사했어요.")}catch{setNotice("링크를 선택해 복사하세요.")}}
 return <div className="sa-viewer"><div className="sa-viewer-image"><img src={spec.image} alt={word.word+" 표본"}/><div><strong>{word.word}</strong><span>{word.reading}</span></div></div>
 <p>{word.description}</p>{spec.url&&<small><a href={spec.url} target="_blank" rel="noreferrer">{spec.author} · {spec.license}</a></small>}
 {received&&<div className="sa-received"><small>A LETTER FOR YOU</small><p>{to&&"To. "+to}</p><p style={{whiteSpace:"pre-wrap"}}>{message}</p></div>}
 {!writing?<button className="sa-secondary" onClick={()=>setWriting(true)}>편지 쓰기 ↗</button>:<div className="sa-fields"><label>받는 사람<input value={to} maxLength={100} onChange={e=>{setTo(e.target.value);setLink("")}}/></label><label>메시지<textarea value={message} maxLength={1000} rows={4} onChange={e=>{setMessage(e.target.value);setLink("")}}/></label></div>}
 <div className="sa-actions"><button className="sa-primary" onClick={()=>void makeLink()}>공유 링크 만들기 ↗</button>{onClose&&<button className="sa-secondary" onClick={onClose}>닫기</button>}</div>
 {link&&<div className="sa-fields"><p>링크를 받은 사람은 카드와 편지를 볼 수 있어요. 사진 카드로 공유됩니다.</p><input readOnly value={link} aria-label="공유 링크"/><div className="sa-actions"><button className="sa-primary" onClick={()=>void share()}>카톡·DM으로 보내기</button><button className="sa-secondary" onClick={()=>void copy()}>링크 복사</button></div></div>}
 {notice&&<p role="status">{notice}</p>}</div>
}
export {decode};
