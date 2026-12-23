import cards from "@/data/cards.json";
import CollectionView from "@/components/CollectionView";
export default function CollectionPage(){return <main className="sa-section"><span className="sa-kicker">NATURE COLLECTIONS</span><h1 className="sa-page-title">Collection</h1><p className="sa-lead">풍경을 먼저 둘러보고, 그 안에 담긴 감각언어를 발견하세요.</p><CollectionView cards={cards}/></main>}
