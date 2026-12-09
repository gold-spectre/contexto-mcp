export default function Inicio() {
  return (
    <main style={{ maxWidth: 560, margin: "15vh auto", padding: "0 20px", lineHeight: 1.5 }}>
      <p style={{ fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", color: "#147BCD", fontWeight: 600 }}>
        Proventio
      </p>
      <h1 style={{ margin: "4px 0 12px" }}>Contexto compartido</h1>
      <p>
        Servidor MCP privado. Conéctalo en Claude, ChatGPT o Gemini con la dirección que termina en <code>/mcp</code>.
      </p>
    </main>
  );
}
