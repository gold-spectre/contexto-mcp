// Registro de proyectos que el MCP puede leer y escribir.
// Agregar un proyecto = crear su rama `contexto` con la carpeta `contexto/`
// en su repo y agregar una línea aquí. El token de GitHub también debe
// tener acceso a ese repo.
//
// Urbaz (7-dic-2026, decisión de Isaac): se agrega solo el contexto GENERAL de
// Urbaz (marketing, desarrollos, pauta), en la rama `contexto-urbaz` de
// crm-urbaz, separado del contexto técnico del CRM (rama `contexto`), que
// sigue fuera. Cuando exista un repo dedicado a Urbaz, se cambia aquí.

// Proventio (28-dic-2026): la agencia. Vive en una rama aparte de crm-project
// (`contexto-proventio`) porque el token de GitHub ya tiene acceso a ese repo.

export const PROYECTOS = {
  proventio: {
    nombre: "Proventio",
    descripcion: "La agencia: marca, sitio, portafolio, propuestas, clientes y herramientas propias.",
    owner: "gold-spectre",
    repo: "crm-project",
    rama: "contexto-proventio",
    carpeta: "contexto",
  },
  cereshub: {
    nombre: "CeresHub",
    descripcion: "CRM propio de Proventio (producto general). Primer cliente: TROBBU.",
    owner: "gold-spectre",
    repo: "crm-project",
    rama: "contexto",
    carpeta: "contexto",
  },
  urbaz: {
    nombre: "Urbaz",
    descripcion: "Urbaz Desarrollos: marketing, desarrollos, pauta, webinars y operación comercial (contexto general, sin el código del CRM).",
    owner: "gold-spectre",
    repo: "crm-urbaz",
    rama: "contexto-urbaz",
    carpeta: "contexto",
  },
  nexoledger: {
    nombre: "Nexo Ledger",
    descripcion: "App de finanzas personales para México (nexoledger.io): React + Vite + Supabase, PWA y Android.",
    owner: "gold-spectre",
    repo: "nexo-ledger",
    rama: "contexto",
    carpeta: "contexto",
  },
};

// Acepta el id o el nombre, sin importar mayúsculas ("CeresHub", "ceres").
export function buscarProyecto(texto) {
  const t = String(texto || "").trim().toLowerCase();
  if (!t) return null;
  if (PROYECTOS[t]) return { id: t, ...PROYECTOS[t] };
  for (const [id, p] of Object.entries(PROYECTOS)) {
    if (p.nombre.toLowerCase() === t || id.startsWith(t) || p.nombre.toLowerCase().startsWith(t)) {
      return { id, ...p };
    }
  }
  return null;
}
