// Orquestador: el "comandante" que despierta a cada agente en su horario.
// - Vigía: lunes a viernes 17:05 (después del cierre de EE. UU.)
// - Analista: domingos 18:51 (resumen semanal)
//
// Vive dentro de la app de Electron (npm run app): al abrirla, el orquestador
// arranca solo y los reportes llegan al dashboard. También puede correr
// suelto en consola con: npm run orquestador

import { turnoVigia } from "./agents/vigia.js";
import { turnoAnalista } from "./agents/analista.js";

export interface ReporteAgente {
  agente: string;
  texto: string;
  fecha: string;
}

interface Horario {
  nombre: string;
  dias: number[]; // 0 = domingo
  hora: number;
  minuto: number;
  tarea: () => Promise<string>;
}

const HORARIOS: Horario[] = [
  { nombre: "Vigía", dias: [1, 2, 3, 4, 5], hora: 17, minuto: 5, tarea: async () => (await turnoVigia()).texto },
  { nombre: "Analista", dias: [0], hora: 18, minuto: 51, tarea: turnoAnalista },
];

/** Arranca los horarios. Cada reporte se entrega al callback (dashboard, consola…). */
export function iniciarOrquestador(alReportar: (reporte: ReporteAgente) => void): void {
  const yaCorrio = new Set<string>();

  const revisar = async (): Promise<void> => {
    const ahora = new Date();
    for (const horario of HORARIOS) {
      const clave = `${horario.nombre}-${ahora.toDateString()}`;
      const esSuMomento =
        horario.dias.includes(ahora.getDay()) &&
        ahora.getHours() === horario.hora &&
        ahora.getMinutes() === horario.minuto;
      if (esSuMomento && !yaCorrio.has(clave)) {
        yaCorrio.add(clave);
        try {
          const texto = await horario.tarea();
          alReportar({ agente: horario.nombre, texto, fecha: ahora.toISOString() });
        } catch (error) {
          alReportar({
            agente: horario.nombre,
            texto: `${horario.nombre} falló: ${(error as Error).message}`,
            fecha: ahora.toISOString(),
          });
        }
      }
    }
  };

  void revisar();
  setInterval(() => void revisar(), 30_000);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("Orquestador en pie. Vigía lun–vie 17:05, Analista dom 18:51. Ctrl+C para parar.");
  iniciarOrquestador((reporte) => console.log(`\n[${reporte.agente}]\n${reporte.texto}`));
}
