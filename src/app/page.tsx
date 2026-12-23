import Link from "next/link";
import cards from "@/data/cards.json";
import Hero from "./Hero";
export default function Home(){
 return <main><Hero/>
 <section className="sa-section"><div className="sa-section-head"><h2>Word library</h2><span className="sa-kicker">12 SENSORY WORDS</span></div><div className="sa-word-grid">{cards.map(c=><Link key={c.id} href={"/library/"+c.id}><strong>{c.word}</strong><small>{c.reading}</small><span>↗</span></Link>)}</div></section></main>
}
