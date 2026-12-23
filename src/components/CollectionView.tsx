"use client";
import Link from "next/link";
import {useState} from "react";
import type cards from "@/data/cards.json";
type Card=typeof cards[number];
const groups=[["물과 빛",["water_glints","moonlight_path","reflected_light"]],["숲의 햇살",["sunlight_through_trees"]],["하늘과 황혼",["sky_glow","cloud_break","twilight"]],["밤의 빛",["moonlight","aurora_borealis"]],["산의 빛",["alpine_glow"]]] as const;
export default function CollectionView({cards}:{cards:Card[]}){
 const [active,setActive]=useState(-1);
 return <><div className="sa-filters">{["전체",...groups.map(g=>g[0])].map((g,i)=><button key={g} className={active===i-1?"active":""} onClick={()=>setActive(i-1)}>{g}</button>)}</div>
 {groups.map(([name,kinds],i)=>(active<0||active===i)&&<section className="sa-theme" key={name}><div className="sa-section-head"><h2>{name}</h2><span className="sa-kicker">COLLECTION 0{i+1}</span></div><div className="sa-photo-grid">{cards.filter(c=>(kinds as readonly string[]).includes(c.phenomenon)).flatMap(c=>c.specimens.slice(0,3).map(s=><Link key={c.id+s.id} href={"/library/"+c.id}><img src={s.image} alt="자연 풍경" loading="lazy"/><span>감각언어 발견하기 ↗</span></Link>))}</div></section>)}</>
}
