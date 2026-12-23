"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import cards from "@/data/cards.json";

const spots=[[5,12,12,-5],[19,25,11,4],[5,48,12,3],[18,68,12,-5],[5,80,11,5],[81,10,12,5],[71,24,12,-4],[86,48,12,-5],[72,69,13,4],[85,81,11,-4],[36,5,11,-4],[54,10,11,5]];

export default function Hero(){
 const track=useRef<HTMLElement>(null);
 useEffect(()=>{
  const el=track.current;
  if(!el) return;
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile=window.matchMedia("(max-width: 760px)");
  let frame=0;
  const draw=()=>{
   frame=0;
   const distance=el.offsetHeight-window.innerHeight;
   const p=motion.matches||mobile.matches||distance<=0?0:Math.max(0,Math.min(1,-el.getBoundingClientRect().top/distance));
   el.style.setProperty("--progress",String(p));
   el.style.setProperty("--title-scale",String(1+p*0.58));
   el.style.setProperty("--spread",String(p));
   el.style.setProperty("--depth",String(1+p*.22));
  };
  const schedule=()=>{if(!frame) frame=requestAnimationFrame(draw)};
  draw();
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);
  motion.addEventListener("change",schedule);
  return ()=>{window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);motion.removeEventListener("change",schedule);cancelAnimationFrame(frame)};
 },[]);
 return <section ref={track} className="sa-hero-track" aria-label="Sensory Archive introduction"><div className="sa-collage">
  <div className="sa-cards">{cards.map((c,i)=>{
   const [x,y,w,r]=spots[i%spots.length];
   return <Link key={c.id} href={"/library/"+c.id} className="sa-acrylic" style={{"--x":x+"%","--y":y+"%","--w":w+"%","--r":r+"deg","--fs":Math.min(2.3,18/Math.max(4,c.word.length))+"vw","--photo":'url("'+c.image+'")',"--drift":(x-45)*.55+"px","--lift":(y-45)*.45+"px"} as React.CSSProperties}><span className="sa-glass"/><small>SA / {String(i+1).padStart(2,"0")}</small><strong>{c.word}</strong><em>{c.reading}</em></Link>
  })}</div>
  <div className="sa-title"><span className="sa-kicker">A LIBRARY OF NATURAL MOMENTS</span><h1><span>Sensory</span><span>Archive</span></h1><p>자연의 순간에 담긴 세계의 감각언어를 발견하세요.</p><div className="sa-actions"><Link className="sa-primary" href="/capture">Let’s capture ↗</Link><Link className="sa-secondary" href="/collection">Explore collection →</Link></div></div>
  <span className="sa-footnote">01 / LIGHT COLLECTION</span><span className="sa-scroll-cue" aria-hidden="true">SCROLL ↓</span>
 </div></section>
}
