import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 저장한 글 본문은 변환 한도(5MB)까지 허용한다. Server Action 기본 한도는 1MB다.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
