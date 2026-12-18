// Orquestador: el "comandante" que despierta a cada agente en su horario.
// - Vigía: lunes a viernes 17:05 (después del cierre de EE. UU.)
// - Analista: domingos 18:51 (resumen semanal)
// Uso: npm run orquestador   (déjalo corriendo; Ctrl+C para parar)

import { turnoVigia } from "./agents/vigia.js";
import { turnoAnalista } from "./agents/analista.js";

interface Horario {
  nombre: string;
  dias: number[]; // 0 = domingo
  hora: number;
  minuto: number;
  tarea: () => Promise<unknown>;
}

const HORARIOS: Horario[] = [
  { nombre: "Vigía", dias: [1, 2, 3, 4, 5], hora: 17, minuto: 5, tarea: async () => console.log((await turnoVigia()).texto) },
  { nombre: "Analista", dias: [0], hora: 18, minuto: 51, tarea: async () => console.log(await turnoAnalista()) },
];

const yaCorrio = new Set<string>();

async function revisar(): Promise<void> {
  const ahora = new Date();
  for (const horario of HORARIOS) {
    const clave = `${horario.nombre}-${ahora.toDateString()}`;
    const esSuMomento =
      horario.dias.includes(ahora.getDay()) &&
      ahora.getHours() === horario.hora &&
      ahora.getMinutes() === horario.minuto;
    if (esSuMomento && !yaCorrio.has(clave)) {
      yaCorrio.add(clave);
      console.log(`\n[${ahora.toLocaleString("es-MX")}] Orquestador despierta al ${horario.nombre}...`);
      try {
        await horario.tarea();
      } catch (error) {
        console.error(`${horario.nombre} falló: ${(error as Error).message}`);
      }
    }
  }
}

console.log("Orquestador en pie. Vigía lun–vie 17:05, Analista dom 18:51. Ctrl+C para parar.");
await revisar();
setInterval(revisar, 30_000);
