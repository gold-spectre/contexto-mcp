// Registro dinámico de clientes (RFC 7591), sin base de datos:
// el client_id es una ficha firmada que guarda las direcciones de regreso.

import { firmar, secretoDeCliente } from "../../lib/firma.js";
import { json, opciones } from "../../lib/http.js";

export const dynamic = "force-dynamic";

function uriValida(u) {
  try {
    const x = new URL(u);
    if (x.hash) return false;
    if (x.protocol === "https:") return true;
    if (x.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(x.hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

export async function POST(req) {
  let cuerpo;
  try {
    cuerpo = await req.json();
  } catch {
    return json({ error: "invalid_client_metadata", error_description: "JSON inválido." }, 400);
  }
  const uris = Array.isArray(cuerpo.redirect_uris) ? cuerpo.redirect_uris.map(String) : [];
  if (!uris.length || uris.length > 10 || !uris.every(uriValida)) {
    return json({ error: "invalid_redirect_uri", error_description: "redirect_uris debe tener de 1 a 10 direcciones https." }, 400);
  }
  const nombre = String(cuerpo.client_name || "Cliente MCP").slice(0, 80);
  const metodo = ["client_secret_post", "client_secret_basic"].includes(cuerpo.token_endpoint_auth_method)
    ? cuerpo.token_endpoint_auth_method
    : "none";

  const clientId = firmar({ t: "cliente", n: nombre, r: uris, m: metodo });
  const respuesta = {
    client_id: clientId,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: nombre,
    redirect_uris: uris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: metodo,
    scope: "contexto",
  };
  if (metodo !== "none") {
    respuesta.client_secret = secretoDeCliente(clientId);
    respuesta.client_secret_expires_at = 0;
  }
  return json(respuesta, 201);
}

export const OPTIONS = opciones;
