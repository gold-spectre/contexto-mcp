import { createHash } from "node:crypto";
import { firmar, verificar, secretoDeCliente, igualSeguro } from "../../lib/firma.js";
import { json, opciones, leerCuerpo } from "../../lib/http.js";

export const dynamic = "force-dynamic";

const ACCESO = 60 * 60 * 24; // 24 horas
const RENOVACION = 60 * 60 * 24 * 90; // 90 días

const error = (codigo, descripcion, status = 400) => json({ error: codigo, error_description: descripcion }, status);

// Obtiene client_id y client_secret del cuerpo o del encabezado Basic.
function credenciales(req, cuerpo) {
  let id = cuerpo.client_id || "";
  let secreto = cuerpo.client_secret || "";
  const auth = req.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("basic ")) {
    try {
      const [u, p] = Buffer.from(auth.slice(6), "base64").toString("utf8").split(":");
      id = decodeURIComponent(u || "");
      secreto = decodeURIComponent(p || "");
    } catch {
      /* se valida abajo */
    }
  }
  return { id, secreto };
}

function emitir(clienteCorto) {
  return {
    access_token: firmar({ t: "acceso", c: clienteCorto }, ACCESO),
    token_type: "Bearer",
    expires_in: ACCESO,
    refresh_token: firmar({ t: "renovar", c: clienteCorto }, RENOVACION),
    scope: "contexto",
  };
}

export async function POST(req) {
  const cuerpo = await leerCuerpo(req);
  const { id, secreto } = credenciales(req, cuerpo);
  const cliente = verificar(id, "cliente");
  if (!cliente) return error("invalid_client", "Cliente desconocido.", 401);
  if (cliente.m !== "none" && !igualSeguro(secreto, secretoDeCliente(id))) {
    return error("invalid_client", "Secreto de cliente incorrecto.", 401);
  }
  const corto = id.slice(-24);

  if (cuerpo.grant_type === "authorization_code") {
    const codigo = verificar(cuerpo.code, "codigo");
    if (!codigo || codigo.c !== corto) return error("invalid_grant", "Código inválido o vencido.");
    if (codigo.r !== cuerpo.redirect_uri) return error("invalid_grant", "redirect_uri no coincide.");
    const verifier = String(cuerpo.code_verifier || "");
    const calculado = createHash("sha256").update(verifier).digest("base64url");
    if (!verifier || !igualSeguro(calculado, codigo.ch)) return error("invalid_grant", "PKCE no coincide.");
    return json(emitir(corto));
  }

  if (cuerpo.grant_type === "refresh_token") {
    const r = verificar(cuerpo.refresh_token, "renovar");
    if (!r || r.c !== corto) return error("invalid_grant", "Token de renovación inválido o vencido.");
    return json(emitir(corto));
  }

  return error("unsupported_grant_type", "Solo authorization_code y refresh_token.");
}

export const OPTIONS = opciones;
