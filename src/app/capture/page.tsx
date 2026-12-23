import cards from "@/data/cards.json";
import Capture from "@/components/Capture";
export default function CapturePage(){return <main className="sa-section"><span className="sa-kicker">FIELD CAPTURE</span><h1 className="sa-page-title">Let’s capture</h1><p className="sa-lead">일상에서 마주친 자연을 올리고 감각언어를 선택해 카드를 만들어보세요.</p><Capture cards={cards}/></main>}
