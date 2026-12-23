"use client";
import {useEffect,useState} from "react";
import CardViewer from "./CardViewer";
import type cards from "@/data/cards.json";
type Word=typeof cards[number];
export default function SpecimenGallery({word}:{word:Word}){
 const [active,setActive]=useState<number|null>(null);
 useEffect(()=>{const id=new URLSearchParams(location.search).get("specimen");if(id){const i=word.specimens.findIndex(s=>s.id===id);if(i>=0)setActive(i)}},[word]);
 return <><p className="sa-muted">감각언어와 연결된 채집 표본 후보 · {word.specimens.length}</p><div className="sa-photo-grid">{word.specimens.map((s,i)=><button key={s.id} className="sa-photo" onClick={()=>setActive(i)}><img src={s.image} alt={word.word+" 표본 "+(i+1)} loading="lazy"/><span>SPECIMEN {String(i+1).padStart(2,"0")} ↗</span></button>)}</div>
 {active!==null&&<div className="sa-modal" role="dialog" aria-modal="true" aria-label="표본 카드"><div className="sa-modal-inner"><CardViewer word={word} spec={word.specimens[active]} onClose={()=>setActive(null)}/></div></div>}</>
}
