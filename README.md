# Contexto Proventio (MCP)

Servidor MCP que comparte la carpeta `contexto/` de cada proyecto de Proventio con Claude, ChatGPT y Gemini.

- Producción: https://contexto-mcp-iota.vercel.app/mcp (Vercel, equipo provent-io, proyecto `contexto-mcp`).
- Sin base de datos: client_id, códigos y tokens son fichas firmadas con `AUTH_SECRET` (HMAC). Cambiar `AUTH_SECRET` cierra todas las sesiones.
- Login de OAuth: una sola contraseña (`ACCESS_PASSWORD`).
- GitHub: token fine-grained (`GITHUB_TOKEN`) con Contents read/write solo en los repos del registro.
- Registro de proyectos: `lib/proyectos.js` (repo, rama y carpeta de cada uno). Solo escribe archivos `*.md` de esa carpeta y rama.

## Agregar un proyecto
1. En el repo del proyecto, crear la rama de contexto y la carpeta `contexto/` con LEEME, REGLAS, ESTADO, PENDIENTES, EN-CURSO y BITACORA.
2. Agregar el proyecto en `lib/proyectos.js`.
3. Dar acceso a ese repo al token fine-grained de `GITHUB_TOKEN`.
4. Redeploy en Vercel.

## Variables de entorno
| Variable | Qué es |
|---|---|
| `AUTH_SECRET` | 48+ caracteres aleatorios. Ya configurada. |
| `ACCESS_PASSWORD` | Contraseña de la pantalla de autorización (12+ caracteres). La pone Isaac. |
| `GITHUB_TOKEN` | Token fine-grained de GitHub. Lo pone Isaac. |
| `PUBLIC_URL` | Opcional: dominio propio, p. ej. https://contexto.theprovent.io |

## Herramientas
listar_proyectos · leer_contexto · leer_archivo · escribir_archivo · registrar_bitacora · tomar_tema · soltar_tema

## Nota
`public/icon-192.png` (logo de Proventio) se sube a mano desde la web de GitHub; el resto del código se subió el 9-dic-2026 desde lo desplegado en producción.
