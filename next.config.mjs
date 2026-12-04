/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,

  // Shop photos are made small in the browser first, so a few MB is plenty.
  // (Vercel itself allows at most 4.5 MB per request.)
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },

  // The landing page and legal pages are plain HTML files in /public.
  // These rewrites keep their clean URLs (/, /terms, /privacy) working.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        { source: "/terms", destination: "/terms.html" },
        { source: "/privacy", destination: "/privacy.html" },
      ],
    };
  },

  // Same security headers you had in vercel.json.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
