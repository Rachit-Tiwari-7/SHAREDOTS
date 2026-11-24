/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@sharedots/protocol"],
  async rewrites() {
    const authBackendUrl = (process.env.WEB_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");
    return [
      {
        source: "/api/v1/:path*",
        destination: `${authBackendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
