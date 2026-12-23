import type { NextConfig } from "next";

// 사이트 본체는 public/index.html 하나(해시 라우팅: #library, #capture, #collection, #w-ko-001 …).
// 예전 Next 페이지 주소는 같은 화면으로 보내 줍니다.
const nextConfig: NextConfig = {
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/index.html" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    const to = (v: string) => `/?v=${v}`;
    return [
      { source: "/library", destination: to("library"), permanent: false },
      { source: "/library/:id", destination: to("w-:id"), permanent: false },
      { source: "/capture", destination: to("capture"), permanent: false },
      { source: "/about", destination: to("about"), permanent: false },
      { source: "/collection", destination: to("collection"), permanent: false },
      { source: "/s/:id", destination: to("letter-:id"), permanent: false },
      { source: "/:p(post|media|contact)", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/model/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
            { source: "/ort/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};

export default nextConfig;
