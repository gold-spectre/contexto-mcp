// Servidor MCP (transporte Streamable HTTP, sin estado: responde JSON).

import { verificar } from "../../lib/firma.js";
import { base, json, opciones, CORS } from "../../lib/http.js";
import { HERRAMIENTAS, INSTRUCCIONES, llamarHerramienta } from "../../lib/herramientas.js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const VERSIONES = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

function noAutorizado(req) {
  const b = base(req);
  return new Response(JSON.stringify({ error: "unauthorized", error_description: "Falta un token de acceso válido." }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "WWW-Authenticate": `Bearer resource_metadata="${b}/.well-known/oauth-protected-resource", scope="contexto"`,
      ...CORS,
    },
  });
}

function autorizado(req) {
  const h = req.headers.get("authorization") || "";
  if (!h.toLowerCase().startsWith("bearer ")) return false;
  return Boolean(verificar(h.slice(7).trim(), "acceso"));
}

const resultado = (id, result) => ({ jsonrpc: "2.0", id, result });
const fallo = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function atender(m, b) {
  if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") return fallo(m?.id, -32600, "Solicitud inválida");
  const esNotificacion = m.id === undefined || m.id === null;

  switch (m.method) {
    case "initialize": {
      const pedida = m.params?.protocolVersion;
      return resultado(m.id, {
        protocolVersion: VERSIONES.includes(pedida) ? pedida : VERSIONES[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "contexto-proventio",
          title: "Contexto Proventio",
          version: "1.1.0",
          websiteUrl: "https://www.theprovent.io",
          icons: [
            { src: `${b}/icon-192.png`, mimeType: "image/png", sizes: ["192x192"] },
          ],
        },
        instructions: INSTRUCCIONES,
      });
    }
    case "ping":
      return resultado(m.id, {});
    case "tools/list":
      return resultado(m.id, { tools: HERRAMIENTAS });
    case "tools/call": {
      const nombre = m.params?.name;
      if (!HERRAMIENTAS.some((h) => h.name === nombre)) return fallo(m.id, -32602, `Herramienta desconocida: ${nombre}`);
      return resultado(m.id, await llamarHerramienta(nombre, m.params?.arguments));
    }
    case "resources/list":
      return resultado(m.id, { resources: [] });
    case "prompts/list":
      return resultado(m.id, { prompts: [] });
    default:
      if (esNotificacion) return null;
      return fallo(m.id, -32601, `Método no soportado: ${m.method}`);
  }
}

export async function POST(req) {
  if (!autorizado(req)) return noAutorizado(req);
  let cuerpo;
  try {
    cuerpo = await req.json();
  } catch {
    return json(fallo(null, -32700, "JSON inválido"), 400);
  }
  if (Array.isArray(cuerpo)) {
    const respuestas = (await Promise.all(cuerpo.map((m) => atender(m, base(req))))).filter(Boolean);
    return respuestas.length ? json(respuestas) : new Response(null, { status: 202, headers: CORS });
  }
  const r = await atender(cuerpo, base(req));
  return r ? json(r) : new Response(null, { status: 202, headers: CORS });
}

export function GET(req) {
  if (!autorizado(req)) return noAutorizado(req);
  return new Response("Este servidor no abre flujo SSE; usa POST.", { status: 405, headers: { Allow: "POST", ...CORS } });
}

export function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: "POST", ...CORS } });
}

export const OPTIONS = opciones;
