export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
};

export function json(datos, status = 200, extra = {}) {
  return new Response(JSON.stringify(datos), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS, ...extra },
  });
}

export function opciones() {
  return new Response(null, { status: 204, headers: CORS });
}

// URL pública del servidor. PUBLIC_URL manda si existe (útil con dominio propio).
export function base(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, "");
  const h = req.headers;
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  if (host) return `${proto}://${host}`;
  return new URL(req.url).origin;
}

// Lee el cuerpo como formulario o JSON.
export async function leerCuerpo(req) {
  const tipo = req.headers.get("content-type") || "";
  if (tipo.includes("application/json")) {
    try {
      return await req.json();
    } catch {
      return {};
    }
  }
  const texto = await req.text();
  return Object.fromEntries(new URLSearchParams(texto));
}
