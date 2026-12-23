import type { Metadata } from "next";
import Nav from "@/components/Nav";
import "./globals.css";
export const metadata: Metadata = {title:"Sensory Archive Library",description:"자연의 순간을 세계의 감각언어로 발견하고 나누는 도서관"};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="ko"><body><Nav/>{children}<footer className="sa-footer"><span>SENSORY ARCHIVE LIBRARY</span><span>자연의 순간을 세계의 언어로</span></footer></body></html>
}
