// Pantalla de autorización: Isaac escribe su contraseña de acceso y
// el servidor devuelve un código de un solo uso (5 minutos) al cliente.

import { firmar, verificar, igualSeguro } from "../../lib/firma.js";

export const dynamic = "force-dynamic";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function pagina({ cliente, campos, error }) {
  const ocultos = Object.entries(campos)
    .filter(([, v]) => v)
    .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`)
    .join("");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Contexto Proventio · Autorizar</title>
<link rel="icon" href="/favicon.ico">
<style>
  :root{color-scheme:light dark;--navy:#011843;--azul:#147BCD;--oro:#B97A1A}
  body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4f6fa;color:#0d1526}
  @media (prefers-color-scheme:dark){body{background:#0b1220;color:#e7ecf5}.card{background:#121b2e!important;border-color:#24304a!important}input{background:#0b1220!important;color:#e7ecf5!important;border-color:#2c3a58!important}}
  .card{width:min(420px,92vw);background:#fff;border:1px solid #dfe5ef;border-radius:14px;padding:28px 26px;box-shadow:0 10px 30px rgba(1,24,67,.08)}
  .marca{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--azul);font-weight:600}
  h1{font-size:21px;margin:6px 0 10px}
  p{line-height:1.5;margin:0 0 16px;font-size:15px}
  label{display:block;font-size:14px;font-weight:600;margin-bottom:6px}
  input[type=password]{width:100%;box-sizing:border-box;padding:12px 14px;font-size:16px;border:1px solid #c9d2e2;border-radius:10px}
  button{margin-top:16px;width:100%;padding:12px;font-size:16px;font-weight:600;border:0;border-radius:10px;background:var(--navy);color:#fff;cursor:pointer}
  button:hover{background:#0a2a63}
  .error{background:#fdecec;color:#8a1c1c;border-radius:8px;padding:10px 12px;font-size:14px;margin-bottom:14px}
  .logo{display:block;border-radius:12px;margin-bottom:12px}
  .nota{font-size:13px;opacity:.75;margin-top:14px}
</style></head>
<body><main class="card">
  <img src="/icon-192.png" alt="Proventio" width="56" height="56" class="logo">
  <div class="marca">Proventio · Contexto compartido</div>
  <h1>Autorizar a «${esc(cliente)}»</h1>
  <p>Esta app podrá leer y escribir la carpeta de contexto de tus proyectos (rama <code>contexto</code>). No puede tocar el código ni producción.</p>
  ${error ? `<div class="error">${esc(error)}</div>` : ""}
  <form method="post" action="/authorize">
    ${ocultos}
    <label for="clave">Contraseña de acceso</label>
    <input id="clave" name="clave" type="password" autocomplete="current-password" required autofocus>
    <button type="submit">Autorizar</button>
  </form>
  <p class="nota">Si no reconoces esta solicitud, cierra esta ventana.</p>
</main></body></html>`;
}

function html(cuerpo, status = 200) {
  return new Response(cuerpo, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self' https: http://localhost:* http://127.0.0.1:*; frame-ancestors 'none'",
    },
  });
}

// Valida los parámetros comunes. Devuelve { cliente, campos } o { fallo }.
function validar(params) {
  const campos = {
    client_id: params.client_id || "",
    redirect_uri: params.redirect_uri || "",
    response_type: params.response_type || "",
    state: params.state || "",
    code_challenge: params.code_challenge || "",
    code_challenge_method: params.code_challenge_method || "",
    scope: params.scope || "",
    resource: params.resource || "",
  };
  const cliente = verificar(campos.client_id, "cliente");
  if (!cliente) return { fallo: "La app no está registrada en este servidor. Vuelve a conectarla desde su configuración." };
  if (!cliente.r.includes(campos.redirect_uri)) return { fallo: "La dirección de regreso no coincide con la que registró la app." };
  if (campos.response_type !== "code") return { fallo: "Solo se admite response_type=code." };
  if (!campos.code_challenge || campos.code_challenge_method !== "S256") return { fallo: "Falta PKCE (code_challenge con S256)." };
  return { cliente, campos };
}

export async function GET(req) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const v = validar(params);
  if (v.fallo) return html(pagina({ cliente: "app desconocida", campos: {}, error: v.fallo }), 400);
  return html(pagina({ cliente: v.cliente.n, campos: v.campos }));
}

export async function POST(req) {
  const params = Object.fromEntries(new URLSearchParams(await req.text()));
  const v = validar(params);
  if (v.fallo) return html(pagina({ cliente: "app desconocida", campos: {}, error: v.fallo }), 400);

  const correcta = process.env.ACCESS_PASSWORD;
  if (!correcta || correcta.length < 12) {
    return html(pagina({ cliente: v.cliente.n, campos: v.campos, error: "El servidor no tiene configurada ACCESS_PASSWORD (12+ caracteres)." }), 500);
  }
  if (!igualSeguro(params.clave || "", correcta)) {
    await new Promise((r) => setTimeout(r, 1500)); // frena intentos repetidos
    return html(pagina({ cliente: v.cliente.n, campos: v.campos, error: "Contraseña incorrecta." }), 401);
  }

  const codigo = firmar(
    {
      t: "codigo",
      c: v.campos.client_id.slice(-24),
      r: v.campos.redirect_uri,
      ch: v.campos.code_challenge,
    },
    300,
  );
  const destino = new URL(v.campos.redirect_uri);
  destino.searchParams.set("code", codigo);
  if (v.campos.state) destino.searchParams.set("state", v.campos.state);
  return new Response(null, { status: 302, headers: { Location: destino.toString(), "Cache-Control": "no-store" } });
}
