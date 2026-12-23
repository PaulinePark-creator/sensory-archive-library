"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export default function Nav() {
 const path=usePathname();
 return <header className="sa-header"><Link className="sa-brand" href="/"><span aria-hidden>✳</span><b>SENSORY ARCHIVE<br/>LIBRARY</b></Link>
 <nav aria-label="Main navigation">{[["Home","/"],["Let’s capture","/capture"],["Collection","/collection"]].map(([label,href])=><Link key={href} className={path===href||(href==="/collection"&&path.startsWith("/collection/"))?"active":""} href={href}>{label}</Link>)}</nav><span className="sa-edition">FIELD EDITION / 01</span></header>
}
