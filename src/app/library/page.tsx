import Link from "next/link";
import cards from "@/data/cards.json";
export default function LibraryPage(){return <main className="sa-section"><span className="sa-kicker">WORD LIBRARY / LIGHT</span><h1 className="sa-page-title">Word library</h1><p className="sa-lead">감각언어를 선택해 그 단어로 기록된 자연의 순간들을 살펴보세요.</p><div className="sa-word-grid">{cards.map(c=><Link key={c.id} href={"/library/"+c.id}><strong>{c.word}</strong><small>{c.reading} · {c.specimens.length} specimens</small><span>↗</span></Link>)}</div></main>}
