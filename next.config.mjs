/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,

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
