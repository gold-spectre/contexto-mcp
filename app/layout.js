export const metadata = { title: "Contexto Proventio", robots: { index: false, follow: false },
  icons: { icon: [{ url: "/icon-192.png", type: "image/png" }], apple: "/icon-192.png" },
};

export default function Layout({ children }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0 }}>{children}</body>
    </html>
  );
}
