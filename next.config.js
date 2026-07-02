/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  optimizeFonts: false,
  images: {
    // Allow product preview images coming from supplier CDNs.
    // Add each supplier's image host here, or set unoptimized: true while testing.
    remotePatterns: [
      { protocol: "https", hostname: "**" }
    ]
  }
};
module.exports = nextConfig;
