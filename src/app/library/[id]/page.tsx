import { notFound } from "next/navigation";
import Link from "next/link";
import cards from "@/data/cards.json";
import SpecimenGallery from "@/components/SpecimenGallery";
export default async function WordPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const word=cards.find(c=>c.id===id);if(!word)notFound();
 return <main className="sa-section"><Link className="sa-back" href="/library">← Word library</Link><span className="sa-kicker">WORD / {word.id.toUpperCase()}</span><h1 className="sa-page-title">{word.word}</h1><p className="sa-lead">{word.reading} · {word.description}</p><SpecimenGallery word={word}/></main>
}
