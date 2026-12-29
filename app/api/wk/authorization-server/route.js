import { base, json, opciones } from "../../../../lib/http.js";
import { LOGO_GOOGLE } from "../../../../lib/logo.js";

export const dynamic = "force-dynamic";

export function GET(req) {
  const b = base(req);
  return json({
    issuer: b,
    authorization_endpoint: `${b}/authorize`,
    token_endpoint: `${b}/token`,
    registration_endpoint: `${b}/register`,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    scopes_supported: ["contexto"],
    logo_uri: LOGO_GOOGLE,
  });
}

export const OPTIONS = opciones;
