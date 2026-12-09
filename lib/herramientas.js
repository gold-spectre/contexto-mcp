import { PROYECTOS, buscarProyecto } from "./proyectos.js";
import { leer, escribir, listarArchivos, modificar, validarArchivo } from "./github.js";

const BASICOS = ["LEEME.md", "REGLAS.md", "ESTADO.md", "EN-CURSO.md", "PENDIENTES.md"];

export const INSTRUCCIONES = `Contexto compartido de los proyectos de Proventio (Isaac). Lo usan Claude, ChatGPT y Gemini sobre los mismos archivos.
Protocolo de cada sesión:
1. Al empezar: leer_contexto del proyecto (si vas a diseñar o construir una función, con incluir_referencias=true). Respeta REGLAS.md siempre.
2. Antes de trabajar un tema: revisa EN-CURSO; si otra sesión lo tiene tomado, no lo toques y avisa a Isaac. Si está libre, usa tomar_tema.
3. Al terminar o pausar: soltar_tema, registrar_bitacora con lo hecho y, si cambió algo, actualiza PENDIENTES.md o ESTADO.md con leer_archivo + escribir_archivo.
4. Quien produce un entregable no lo revisa: otro modelo lo revisa.
5. Nunca escribas secretos, contraseñas ni datos personales de leads. Contesta siempre en español.
Este servidor solo lee y escribe la carpeta contexto/ de la rama contexto de cada proyecto; no toca el código ni producción.`;

const MODELO = {
  type: "string",
  description: "Quién escribe: claude, chatgpt, gemini u otro. Queda en el historial de cambios.",
};
const PROYECTO = {
  type: "string",
  description: `Proyecto. Disponibles: ${Object.entries(PROYECTOS)
    .map(([id, p]) => `${id} (${p.nombre})`)
    .join(", ")}.`,
};

const SOLO_LECTURA = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const ESCRITURA = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };

export const HERRAMIENTAS = [
  {
    name: "listar_proyectos",
    title: "Listar proyectos",
    description: "Lista los proyectos de Proventio que tienen contexto compartido.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: SOLO_LECTURA,
  },
  {
    name: "leer_contexto",
    title: "Leer contexto del proyecto",
    description:
      "Úsala al empezar cualquier sesión. Devuelve LEEME, REGLAS, ESTADO, EN-CURSO y PENDIENTES del proyecto (y REFERENCIAS si se pide), con el sha de cada archivo.",
    inputSchema: {
      type: "object",
      properties: {
        proyecto: PROYECTO,
        incluir_referencias: {
          type: "boolean",
          description: "true para incluir REFERENCIAS.md (repos de referencia, hoja de ruta y visión). Úsalo antes de diseñar o construir una función.",
        },
      },
      required: ["proyecto"],
      additionalProperties: false,
    },
    annotations: SOLO_LECTURA,
  },
  {
    name: "leer_archivo",
    title: "Leer un archivo de contexto",
    description: "Lee un archivo de la carpeta contexto/ (por ejemplo BITACORA.md) y devuelve su contenido y su sha. Sin archivo, lista los archivos disponibles.",
    inputSchema: {
      type: "object",
      properties: {
        proyecto: PROYECTO,
        archivo: { type: "string", description: "Nombre del archivo, por ejemplo PENDIENTES.md. Vacío para listar." },
      },
      required: ["proyecto"],
      additionalProperties: false,
    },
    annotations: SOLO_LECTURA,
  },
  {
    name: "escribir_archivo",
    title: "Escribir un archivo de contexto",
    description:
      "Reemplaza el contenido completo de un archivo de contexto/ (o crea uno nuevo). Primero léelo con leer_archivo y pasa su sha; si otra sesión lo cambió en medio, se rechaza para no pisar su trabajo. No uses esta herramienta para REGLAS.md salvo que Isaac lo pida.",
    inputSchema: {
      type: "object",
      properties: {
        proyecto: PROYECTO,
        archivo: { type: "string", description: "Nombre del archivo, por ejemplo PENDIENTES.md." },
        contenido: { type: "string", description: "Contenido completo nuevo del archivo, en Markdown." },
        sha: { type: "string", description: "sha que devolvió leer_archivo. Omítelo solo si el archivo es nuevo." },
        modelo: MODELO,
        resumen: { type: "string", description: "Una línea que explique el cambio." },
      },
      required: ["proyecto", "archivo", "contenido", "modelo", "resumen"],
      additionalProperties: false,
    },
    annotations: ESCRITURA,
  },
  {
    name: "registrar_bitacora",
    title: "Registrar en la bitácora",
    description: "Agrega una línea arriba de BITACORA.md con lo que se hizo. Úsala al terminar cada entrega.",
    inputSchema: {
      type: "object",
      properties: {
        proyecto: PROYECTO,
        que: { type: "string", description: "Qué se hizo, en una o dos frases." },
        referencia: { type: "string", description: "PR, commit o enlace del entregable, si hay." },
        modelo: MODELO,
      },
      required: ["proyecto", "que", "modelo"],
      additionalProperties: false,
    },
    annotations: ESCRITURA,
  },
  {
    name: "tomar_tema",
    title: "Tomar un tema",
    description: "Anota en EN-CURSO.md que esta sesión está trabajando un tema, para que otras sesiones no lo toquen. Revisa antes con leer_contexto que nadie lo tenga.",
    inputSchema: {
      type: "object",
      properties: {
        proyecto: PROYECTO,
        sesion: { type: "string", description: "Nombre corto de la sesión, por ejemplo «ChatGPT-landing». Se usa para soltar el tema después." },
        tema: { type: "string", description: "Qué vas a trabajar." },
        archivos: { type: "string", description: "Archivos o sistemas que vas a tocar." },
        modelo: MODELO,
      },
      required: ["proyecto", "sesion", "tema", "modelo"],
      additionalProperties: false,
    },
    annotations: ESCRITURA,
  },
  {
    name: "soltar_tema",
    title: "Soltar un tema",
    description: "Quita de EN-CURSO.md las filas de esta sesión al terminar o pausar.",
    inputSchema: {
      type: "object",
      properties: {
        proyecto: PROYECTO,
        sesion: { type: "string", description: "El mismo nombre de sesión que usaste en tomar_tema." },
        modelo: MODELO,
      },
      required: ["proyecto", "sesion", "modelo"],
      additionalProperties: false,
    },
    annotations: ESCRITURA,
  },
];

function proyectoONada(id) {
  const p = buscarProyecto(id);
  if (!p) {
    throw new Error(`No conozco el proyecto «${id}». Disponibles: ${Object.keys(PROYECTOS).join(", ")}.`);
  }
  return p;
}

function hoy() {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

function dia() {
  return new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "short" })
    .format(new Date())
    .replace(".", "")
    .replace(" ", "-");
}

const celda = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\s*\n\s*/g, " ").trim().slice(0, 400) || "—";
const nombreModelo = (m) => celda(m).slice(0, 40);

// Inserta una fila justo después del separador de la primera tabla (--- de encabezado).
function insertarFila(md, fila, quitarVacias) {
  const lineas = md.split("\n");
  const i = lineas.findIndex((l) => /^\|\s*-{3,}/.test(l.trim()));
  if (i === -1) return md.trimEnd() + "\n" + fila + "\n";
  let resto = lineas.slice(i + 1);
  if (quitarVacias) resto = resto.filter((l) => !/^\|\s*—\s*\|\s*—\s*\|/.test(l.trim()));
  return [...lineas.slice(0, i + 1), fila, ...resto].join("\n");
}

async function ejecutar(nombre, a) {
  switch (nombre) {
    case "listar_proyectos": {
      return Object.entries(PROYECTOS)
        .map(([id, p]) => `- **${id}** — ${p.nombre}: ${p.descripcion} (repo ${p.owner}/${p.repo}, rama ${p.rama}, carpeta ${p.carpeta}/)`)
        .join("\n");
    }

    case "leer_contexto": {
      const p = proyectoONada(a.proyecto);
      const archivos = [...BASICOS, ...(a.incluir_referencias ? ["REFERENCIAS.md"] : [])];
      const leidos = await Promise.all(archivos.map((f) => leer(p, f).then((r) => [f, r])));
      const partes = [`# Contexto de ${p.nombre} (${p.owner}/${p.repo}, rama ${p.rama})`, `Leído: ${hoy()} (hora de México).`];
      for (const [f, r] of leidos) {
        partes.push(`\n---\n## ${f}${r ? `  (sha: ${r.sha})` : "  (no existe)"}\n\n${r ? r.contenido : ""}`);
      }
      if (!a.incluir_referencias) {
        partes.push("\n---\nREFERENCIAS.md no se incluyó. Pídelo con incluir_referencias=true si vas a diseñar o construir una función.");
      }
      return partes.join("\n");
    }

    case "leer_archivo": {
      const p = proyectoONada(a.proyecto);
      if (!a.archivo) {
        const lista = await listarArchivos(p);
        return `Archivos en ${p.carpeta}/ de ${p.nombre}:\n` + lista.map((x) => `- ${x.nombre} (${x.bytes} bytes)`).join("\n");
      }
      const f = validarArchivo(a.archivo);
      const r = await leer(p, f);
      if (!r) return `El archivo ${f} no existe en ${p.nombre}. Puedes crearlo con escribir_archivo (sin sha).`;
      return `## ${f}\nsha: ${r.sha}\n\n${r.contenido}`;
    }

    case "escribir_archivo": {
      const p = proyectoONada(a.proyecto);
      const f = validarArchivo(a.archivo);
      const contenido = String(a.contenido ?? "");
      if (!contenido.trim()) throw new Error("El contenido está vacío. Para no borrar el archivo por error, este servidor no acepta contenido vacío.");
      if (contenido.length > 200_000) throw new Error("El contenido pasa de 200 KB; divídelo en varios archivos.");
      const r = await escribir(p, f, contenido.endsWith("\n") ? contenido : contenido + "\n", a.sha, `contexto(${nombreModelo(a.modelo)}): ${celda(a.resumen)}`);
      return `Guardado ${f} en ${p.nombre}. Nuevo sha: ${r.sha}. Commit: ${r.url || r.commit}`;
    }

    case "registrar_bitacora": {
      const p = proyectoONada(a.proyecto);
      const fila = `| ${dia()} | ${celda(a.que)} | ${celda(a.referencia)} | ${nombreModelo(a.modelo)} |`;
      const r = await modificar(
        p,
        "BITACORA.md",
        (actual) =>
          insertarFila(
            actual || "# Bitácora (más reciente arriba)\n\n| Fecha | Qué | PR / commit | Modelo |\n|---|---|---|---|\n",
            fila,
            false,
          ),
        `contexto(${nombreModelo(a.modelo)}): bitácora`,
      );
      return `Registrado en BITACORA.md de ${p.nombre}: ${fila}\nCommit: ${r.url || r.commit}`;
    }

    case "tomar_tema": {
      const p = proyectoONada(a.proyecto);
      const sesion = celda(a.sesion);
      const fila = `| ${sesion} / ${nombreModelo(a.modelo)} | ${celda(a.tema)} | ${celda(a.archivos)} | ${hoy()} |`;
      const r = await modificar(
        p,
        "EN-CURSO.md",
        (actual) =>
          insertarFila(
            actual ||
              "# En curso (tablero de candados)\n\nCada sesión anota al empezar y borra su fila al terminar.\n\n| Sesión / modelo | Tema | Archivos o sistemas | Desde |\n|---|---|---|---|\n",
            fila,
            true,
          ),
        `contexto(${nombreModelo(a.modelo)}): toma «${celda(a.tema).slice(0, 60)}»`,
      );
      return `Tema tomado en EN-CURSO.md de ${p.nombre}: ${fila}\nAl terminar, usa soltar_tema con sesion="${sesion}". Commit: ${r.url || r.commit}`;
    }

    case "soltar_tema": {
      const p = proyectoONada(a.proyecto);
      const sesion = celda(a.sesion).toLowerCase();
      let quitadas = 0;
      const r = await modificar(
        p,
        "EN-CURSO.md",
        (actual) => {
          if (!actual) return "# En curso (tablero de candados)\n\n| Sesión / modelo | Tema | Archivos o sistemas | Desde |\n|---|---|---|---|\n| — | — | — | — |\n";
          quitadas = 0;
          const lineas = actual.split("\n").filter((l) => {
            const m = l.trim().match(/^\|\s*([^|]+?)\s*\|/);
            if (!m) return true;
            const primera = m[1].toLowerCase();
            if (primera === sesion || primera.startsWith(sesion + " /")) {
              quitadas++;
              return false;
            }
            return true;
          });
          let md = lineas.join("\n");
          const i = lineas.findIndex((l) => /^\|\s*-{3,}/.test(l.trim()));
          const hayFilas = i !== -1 && lineas.slice(i + 1).some((l) => l.trim().startsWith("|"));
          if (i !== -1 && !hayFilas) md = insertarFila(md, "| — | — | — | — |", false);
          return md;
        },
        `contexto(${nombreModelo(a.modelo)}): suelta tema de ${sesion}`,
      );
      return quitadas
        ? `Se quitaron ${quitadas} fila(s) de «${a.sesion}» en EN-CURSO.md. Recuerda registrar_bitacora si entregaste algo. Commit: ${r.url || r.commit}`
        : `No había filas de «${a.sesion}» en EN-CURSO.md (no se cambió nada de fondo).`;
    }

    default:
      throw Object.assign(new Error(`Herramienta desconocida: ${nombre}`), { desconocida: true });
  }
}

export async function llamarHerramienta(nombre, args) {
  try {
    const texto = await ejecutar(nombre, args || {});
    return { content: [{ type: "text", text: texto }] };
  } catch (e) {
    if (e.desconocida) throw e;
    return { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true };
  }
}
