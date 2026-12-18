// Tipos compartidos del equipo Sentinel Picks & Shovels.

export interface EmpresaWatchlist {
  simbolo: string;
  nombre: string;
}

export interface Config {
  watchlist: EmpresaWatchlist[];
  umbralAlertaPorcentaje: number;
  capitalFicticioAccionesMXN: number;
  costoFicticioPorOperacion: number;
  simulador: { simbolo: string; apalancamiento: number; montoFicticioMXN: number };
}

export interface Precios {
  simbolo: string;
  precio: number;
  fechaCierre: string;
  cambioDiaPorcentaje: number;
  cambioSemanaPorcentaje: number;
  historial: { fecha: string; cierre: number }[];
}

export type ResultadoWatchlist = EmpresaWatchlist &
  Partial<Precios> & { error?: string };

export interface IdeaPractica {
  id: number;
  fecha: string;
  simbolo: string;
  precioEntrada: number;
  montoFicticioMXN: number;
  razon: string;
  fechaRevision: string;
  estado: "en-curso" | "cerrada";
  ultimoPrecio?: number;
  ultimoResultadoMXN?: number;
}

export interface RegistroPractica {
  capitalFicticioMXN: number;
  ideas: IdeaPractica[];
}

export interface PosicionFuturos {
  id: number;
  fecha: string;
  simbolo: string;
  direccion: "long" | "short";
  apalancamiento: number;
  precioEntrada: number;
  montoFicticioMXN: number;
  estado: "en-curso" | "cerrada";
}

export interface SimulacionFuturos {
  posiciones: PosicionFuturos[];
}
