// 사이트 본체는 public/index.html(정적)입니다. 이 레이아웃은 API 라우트와 404용 최소 틀입니다.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
