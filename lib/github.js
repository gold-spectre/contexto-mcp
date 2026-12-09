// Acceso a GitHub limitado a la carpeta de contexto de cada proyecto.

const API = "https://api.github.com";

function token() {
  const t = process.env.GITHUB_TOKEN;
  if (!t) throw new Error("Falta GITHUB_TOKEN en las variables de entorno del servidor.");
  return t;
}

async function gh(ruta, opciones = {}) {
  const res = await fetch(API + ruta, {
    ...opciones,
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "contexto-mcp-proventio",
      ...(opciones.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  const texto = await res.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = { message: texto };
  }
  return { status: res.status, datos };
}

// Solo nombres de archivo simples dentro de la carpeta (nada de rutas ni ..).
export function validarArchivo(nombre) {
  const n = String(nombre || "").trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}\.md$/.test(n) || n.includes("..")) {
    throw new Error("Nombre de archivo no permitido. Usa un nombre simple terminado en .md, por ejemplo PENDIENTES.md.");
  }
  return n;
}

function ruta(p, archivo) {
  return `/repos/${p.owner}/${p.repo}/contents/${p.carpeta}/${encodeURIComponent(archivo)}`;
}

export async function listarArchivos(p) {
  const { status, datos } = await gh(`/repos/${p.owner}/${p.repo}/contents/${p.carpeta}?ref=${encodeURIComponent(p.rama)}`);
  if (status !== 200) throw new Error(`GitHub respondió ${status} al listar ${p.carpeta}/: ${datos?.message || ""}`);
  return datos.filter((x) => x.type === "file").map((x) => ({ nombre: x.name, bytes: x.size, sha: x.sha }));
}

export async function leer(p, archivo) {
  const { status, datos } = await gh(`${ruta(p, archivo)}?ref=${encodeURIComponent(p.rama)}`);
  if (status === 404) return null;
  if (status !== 200) throw new Error(`GitHub respondió ${status} al leer ${archivo}: ${datos?.message || ""}`);
  return { contenido: Buffer.from(datos.content, "base64").toString("utf8"), sha: datos.sha };
}

// Escribe con control de concurrencia: si `sha` no coincide, GitHub rechaza (409).
export async function escribir(p, archivo, contenido, sha, mensaje) {
  const cuerpo = {
    message: mensaje,
    content: Buffer.from(contenido, "utf8").toString("base64"),
    branch: p.rama,
  };
  if (sha) cuerpo.sha = sha;
  const { status, datos } = await gh(ruta(p, archivo), { method: "PUT", body: JSON.stringify(cuerpo) });
  if (status === 200 || status === 201) {
    return { sha: datos.content?.sha, commit: datos.commit?.sha, url: datos.commit?.html_url };
  }
  if (status === 409 || status === 422) {
    const e = new Error(
      `El archivo ${archivo} cambió desde que lo leíste (o falta el sha). Vuelve a leerlo con leer_archivo y aplica tu cambio sobre la versión nueva.`,
    );
    e.conflicto = true;
    throw e;
  }
  throw new Error(`GitHub respondió ${status} al escribir ${archivo}: ${datos?.message || ""}`);
}

// Lee, transforma y escribe; reintenta una vez si otra sesión escribió en medio.
export async function modificar(p, archivo, transformar, mensaje) {
  for (let intento = 0; intento < 2; intento++) {
    const actual = await leer(p, archivo);
    const nuevo = transformar(actual ? actual.contenido : null);
    try {
      return await escribir(p, archivo, nuevo, actual?.sha, mensaje);
    } catch (e) {
      if (!e.conflicto || intento === 1) throw e;
    }
  }
}
