// Fichas firmadas con HMAC-SHA256 (sin base de datos).
// Se usan para client_id, códigos de autorización y tokens de acceso.
// Cambiar AUTH_SECRET invalida todo de golpe (cierra todas las sesiones).

import { createHmac, timingSafeEqual } from "node:crypto";

function secreto() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("Falta AUTH_SECRET (32+ caracteres) en las variables de entorno.");
  return s;
}

const b64u = (buf) => Buffer.from(buf).toString("base64url");

export function firmar(datos, segundos) {
  const cuerpo = { ...datos, iat: Math.floor(Date.now() / 1000) };
  if (segundos) cuerpo.exp = cuerpo.iat + segundos;
  const carga = b64u(JSON.stringify(cuerpo));
  const sig = createHmac("sha256", secreto()).update(carga).digest("base64url");
  return `${carga}.${sig}`;
}

export function verificar(ficha, tipo) {
  if (typeof ficha !== "string" || ficha.length > 8000) return null;
  const partes = ficha.split(".");
  if (partes.length !== 2) return null;
  const [carga, sig] = partes;
  const esperada = createHmac("sha256", secreto()).update(carga).digest();
  let recibida;
  try {
    recibida = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  let datos;
  try {
    datos = JSON.parse(Buffer.from(carga, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (tipo && datos.t !== tipo) return null;
  if (datos.exp && datos.exp < Math.floor(Date.now() / 1000)) return null;
  return datos;
}

// Secreto de cliente derivado del client_id (para clientes que piden client_secret).
export function secretoDeCliente(clientId) {
  return createHmac("sha256", secreto()).update("cliente:" + clientId).digest("base64url");
}

export function igualSeguro(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  if (x.length !== y.length) return false;
  return timingSafeEqual(x, y);
}
