import Link from "next/link";
import cards from "@/data/cards.json";
const spots=[[5,12,12,-5],[19,25,11,4],[5,48,12,3],[18,68,12,-5],[5,80,11,5],[81,10,12,5],[71,24,12,-4],[86,48,12,-5],[72,69,13,4],[85,81,11,-4],[36,5,11,-4],[54,10,11,5]];
export default function Home(){
 return <main><section className="sa-collage"><div className="sa-cards">{cards.map((c,i)=>{
 const [x,y,w,r]=spots[i];return <Link key={c.id} href={"/library/"+c.id} className="sa-acrylic" style={{"--x":x+"%","--y":y+"%","--w":w+"%","--r":r+"deg","--fs":Math.min(2.3,18/Math.max(4,c.word.length))+"vw","--photo":'url("'+c.image+'")'} as React.CSSProperties}><span className="sa-glass"/><small>SA / {String(i+1).padStart(2,"0")}</small><strong>{c.word}</strong><em>{c.reading}</em></Link>
 })}</div><div className="sa-title"><span className="sa-kicker">A LIBRARY OF NATURAL MOMENTS</span><h1>Sensory<br/>Archive</h1><p>자연의 순간에 담긴 세계의 감각언어를 발견하세요.</p><div className="sa-actions"><Link className="sa-primary" href="/capture">Let’s capture ↗</Link><Link className="sa-secondary" href="/collection">Explore collection →</Link></div></div><span className="sa-footnote">01 / LIGHT COLLECTION</span></section>
 <section className="sa-section"><div className="sa-section-head"><h2>Word library</h2><span className="sa-kicker">12 SENSORY WORDS</span></div><div className="sa-word-grid">{cards.map(c=><Link key={c.id} href={"/library/"+c.id}><strong>{c.word}</strong><small>{c.reading}</small><span>↗</span></Link>)}</div></section></main>
}
