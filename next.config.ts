import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the same Wi-Fi load the dev server's scripts (otherwise buttons do nothing). Dev only.
  allowedDevOrigins: ["192.168.1.3", "192.168.1.*"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Receipt pages carry a person's name and amount behind an unguessable link: never cached, never indexed, no referrer.
        source: "/r/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  // The receipt PDF reads its fonts from disk, so the deployment must ship them with those routes.
  outputFileTracingIncludes: {
    "/r/*": ["./src/modules/receipts/fonts/**/*", "./public/receipt-form.jpg"],
    "/api/receipts/*": ["./src/modules/receipts/fonts/**/*", "./public/receipt-form.jpg"],
  },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
