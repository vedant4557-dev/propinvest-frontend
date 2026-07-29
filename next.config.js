/** @type {import('next').NextConfig} */

const securityHeaders = [
  // Prevent MIME sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Prevent clickjacking
  { key: "X-Frame-Options", value: "DENY" },
  // Stop XSS in old browsers
  { key: "X-XSS-Protection", value: "1; mode=block" },
  // Control referrer info
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // DNS prefetch control
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // Permissions policy — restrict unneeded browser features
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  // Content Security Policy
  // - default-src: block everything not explicitly allowed
  // - script-src: self + inline needed for Next.js hydration
  // - connect-src: backend API + Supabase
  // - style-src: self + unsafe-inline for Tailwind
  // Tighten this further after confirming no eval() usage
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'", // unsafe-eval needed by Next.js dev; tighten in prod
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      `connect-src 'self' ${process.env.NEXT_PUBLIC_API_URL || "https://propinvest-ai-production.up.railway.app"} https://*.supabase.co wss://*.supabase.co`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig = {
  reactStrictMode: true,

  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },

  // Disable x-powered-by header (hides Next.js fingerprint)
  poweredByHeader: false,

  // Compress responses
  compress: true,

  // Only allow images from trusted domains
  images: {
    domains: [],
    formats: ["image/avif", "image/webp"],
  },

  // Strict mode for catching issues early
  experimental: {
    // Improve tree-shaking
    optimizePackageImports: ["recharts"],
  },
};

module.exports = nextConfig;
