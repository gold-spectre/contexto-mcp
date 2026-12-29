// Logo de Proventio para las IA. El primero va en un dominio de Google a propósito:
// según pruebas publicadas, Gemini solo lee icons[0] y bloquea imágenes de otros dominios.
// Es el logo cuadrado con fondo blanco, compartido desde el Drive de Isaac.
export const LOGO_GOOGLE = "https://lh3.googleusercontent.com/d/1qf9Ylyhqn1y3eDqCBvkAcDVX2xFjL_Dt";

export const iconos = (b) => [
  { src: LOGO_GOOGLE, mimeType: "image/png", sizes: ["512x512"] },
  { src: `${b}/icon-192.png`, mimeType: "image/png", sizes: ["192x192"] },
];
