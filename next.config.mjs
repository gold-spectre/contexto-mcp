/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: "/favicon.ico", destination: "/icon-192.png" },
      { source: "/apple-touch-icon.png", destination: "/icon-192.png" },
      { source: "/.well-known/oauth-protected-resource", destination: "/api/wk/protected-resource" },
      { source: "/.well-known/oauth-protected-resource/:path*", destination: "/api/wk/protected-resource" },
      { source: "/.well-known/oauth-authorization-server", destination: "/api/wk/authorization-server" },
      { source: "/.well-known/oauth-authorization-server/:path*", destination: "/api/wk/authorization-server" },
      { source: "/.well-known/openid-configuration", destination: "/api/wk/authorization-server" },
      { source: "/.well-known/openid-configuration/:path*", destination: "/api/wk/authorization-server" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
