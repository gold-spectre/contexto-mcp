import { base, json, opciones } from "../../../../lib/http.js";
import { LOGO_GOOGLE } from "../../../../lib/logo.js";

export const dynamic = "force-dynamic";

export function GET(req) {
  const b = base(req);
  return json({
    resource: `${b}/mcp`,
    authorization_servers: [b],
    scopes_supported: ["contexto"],
    bearer_methods_supported: ["header"],
    resource_name: "Contexto Proventio",
    logo_uri: LOGO_GOOGLE,
  });
}

export const OPTIONS = opciones;
