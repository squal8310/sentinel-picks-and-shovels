// Servidor MCP (Model Context Protocol) de Sentinel Picks & Shovels.
// Expone a los agentes como herramientas para que un cliente MCP
// (Claude Code, Devin, Cursor, etc.) pueda llamarlos: revisar el Vigía,
// pedir el resumen del Analista, ver el simulador y consultar precios.
// Transporte: stdio. Uso: npm run mcp
//
// Ejemplo de configuración en un cliente MCP:
// {
//   "mcpServers": {
//     "sentinel-picks-and-shovels": {
//       "command": "node",
//       "args": ["/ruta/al/proyecto/dist/src/mcp/servidor.js"]
//     }
//   }
// }

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { turnoVigia } from "../agents/vigia.js";
import { turnoAnalista } from "../agents/analista.js";
import { turnoSimulador } from "../agents/simulador.js";
import { obtenerPrecios, fmtUSD, fmtPct } from "../lib/precios.js";
import { cargarConfig } from "../lib/config.js";

const servidor = new McpServer({
  name: "sentinel-picks-and-shovels",
  version: "1.0.0",
});

const texto = (t: string) => ({ content: [{ type: "text" as const, text: t }] });

servidor.registerTool(
  "vigia_revisar",
  {
    title: "Revisar la watchlist (Agente Vigía)",
    description:
      "Revisa el cierre del día de las empresas picks-and-shovels vigiladas y reporta solo las que se movieron ±3% o más. Información educativa, sin recomendaciones.",
    inputSchema: {},
  },
  async () => texto((await turnoVigia()).texto)
);

servidor.registerTool(
  "analista_resumen",
  {
    title: "Resumen semanal (Agente Analista)",
    description:
      "Resumen semanal de la watchlist (precio, cambio del día y de la semana) y revisión del registro de práctica con dinero ficticio.",
    inputSchema: {},
  },
  async () => texto(await turnoAnalista())
);

servidor.registerTool(
  "simulador_estado",
  {
    title: "Estado del simulador de futuros",
    description:
      "Cómo van las posiciones ficticias long/short de BTC con apalancamiento. Dinero virtual, sin cuenta ni credenciales.",
    inputSchema: {},
  },
  async () => texto(await turnoSimulador())
);

servidor.registerTool(
  "precios_obtener",
  {
    title: "Precio de un símbolo",
    description: "Precio de cierre más reciente, cambio del día y de la semana de un símbolo (ej. TSM, ASML, BTC-USD).",
    inputSchema: { simbolo: z.string().describe("Símbolo bursátil, ej. TSM") },
  },
  async ({ simbolo }) => {
    const p = await obtenerPrecios(simbolo.toUpperCase());
    return texto(
      `${p.simbolo}: ${fmtUSD(p.precio)} (cierre ${p.fechaCierre}) | día ${fmtPct(p.cambioDiaPorcentaje)} | semana ${fmtPct(p.cambioSemanaPorcentaje)}`
    );
  }
);

servidor.registerTool(
  "watchlist_ver",
  {
    title: "Ver la watchlist",
    description: "Lista de empresas picks-and-shovels vigiladas y el umbral de alerta configurado.",
    inputSchema: {},
  },
  async () => {
    const config = await cargarConfig();
    const lista = config.watchlist.map((e) => `- ${e.nombre} (${e.simbolo})`).join("\n");
    return texto(`Watchlist (umbral ±${config.umbralAlertaPorcentaje}%):\n${lista}`);
  }
);

const transporte = new StdioServerTransport();
await servidor.connect(transporte);
console.error("MCP sentinel-picks-and-shovels escuchando por stdio.");
