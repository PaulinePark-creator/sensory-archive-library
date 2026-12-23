"use client";
import {useEffect,useState} from "react";
import type cards from "@/data/cards.json";
import CardViewer,{decode} from "./CardViewer";
type Word=typeof cards[number];
export default function Capture({cards}:{cards:Word[]}){
 const [image,setImage]=useState(""),[index,setIndex]=useState(-1),[ready,setReady]=useState(false),[hint,setHint]=useState("");
 useEffect(()=>{if(location.hash.startsWith("#card=")){try{const p=decode(location.hash.slice(6));const i=cards.findIndex(c=>c.id===p.id);if(i>=0&&typeof p.image==="string"&&p.image.startsWith("data:image/jpeg;base64,")&&p.image.length<200000){setImage(p.image);setIndex(i);setReady(true);setHint("공유받은 카드")}}catch{}}},[cards]);
 function load(file?:File){if(!file)return;if(!file.type.startsWith("image/")){setHint("사진 파일을 선택하세요.");return}
  const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const cv=document.createElement("canvas");const scale=Math.min(1,1000/Math.max(im.width,im.height));cv.width=Math.round(im.width*scale);cv.height=Math.round(im.height*scale);const ctx=cv.getContext("2d")!;ctx.drawImage(im,0,0,cv.width,cv.height);setImage(cv.toDataURL("image/jpeg",.85));setReady(false);setIndex(-1);setHint("사진의 현상에 맞는 감각언어를 직접 확인하세요.");URL.revokeObjectURL(url)};
  im.onerror=()=>{setHint("사진을 열 수 없어요.");URL.revokeObjectURL(url)};im.src=url;
 }
 const word=cards[index];
 return <div className="sa-capture"><div className="sa-fields"><label>사진 업로드<input type="file" accept="image/*" onChange={e=>load(e.target.files?.[0])}/></label><label>카메라 촬영<input type="file" accept="image/*" capture="environment" onChange={e=>load(e.target.files?.[0])}/></label></div>
 {hint&&<p className="sa-muted">{hint}</p>}{image&&<><img className="sa-upload-preview" src={image} alt="채집 사진"/>{!ready&&<div className="sa-fields"><label>감각언어 확인<select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={-1}>단어 선택</option>{cards.map((c,i)=><option key={c.id} value={i}>{c.word} · {c.reading}</option>)}</select></label><button className="sa-primary" disabled={index<0} onClick={()=>setReady(true)}>카드 만들기 ↗</button><p className="sa-muted">자동 이미지 판별은 연결 전입니다. 단어를 직접 선택해주세요.</p></div>}
 {ready&&word&&<CardViewer key={word.id+image.slice(-20)} word={word} spec={{image,author:"개인 채집",license:"개인 기록",url:""}} uploaded/>}</>}</div>
}
