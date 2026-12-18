# ⛏️ Sentinel Picks & Shovels

En la fiebre del oro, los que se hicieron ricos no fueron los que buscaban oro:
fueron los que vendían **palas y picos**. Este proyecto vigila a los que venden
las palas y los picos de la fiebre actual, la de la inteligencia artificial:
las empresas que fabrican las máquinas, los chips y los materiales sin los
cuales nadie puede construir nada.

Equipo de agentes en **Node.js + TypeScript** en todo: agentes, servidor
**MCP** y frontend de escritorio en **Electron**. Un **Vigía** alerta solo
cuando algo se mueve fuerte, un **Analista** resume la semana y revisa la
práctica, y un **simulador de futuros** enseña long/short con apalancamiento
sin arriesgar dinero.

> ⚠️ **Educativo.** Todo el dinero es ficticio (paper trading). Ningún agente
> ejecuta operaciones reales ni recomienda comprar o vender. Las ideas se
> prueban en papel primero, y se cuentan también las que salen mal.

## Arquitectura

```mermaid
flowchart TD
    subgraph Clientes
        CLI[💻 CLI<br/>npm run vigia / analista / simulador]
        APP[🖥️ Electron<br/>ventana negro y dorado]
        MCPCLI[🤖 Cliente MCP<br/>Claude Code · Devin · Cursor]
    end

    O[🎖️ Orquestador<br/>horarios automáticos]
    V[👁️ Agente Vigía<br/>lun–vie 17:05 · alerta ±3%]
    A[📊 Agente Analista<br/>domingos 18:51 · resumen semanal]
    S[₿ Simulador de futuros<br/>long / short x3 ficticio]
    MCP[🔌 Servidor MCP<br/>src/mcp/servidor.ts · stdio]

    P[(Precios<br/>Yahoo Finance API pública)]
    R[(Registro de práctica<br/>data/registro-practica.json)]
    F[(Simulación<br/>data/simulacion-futuros.json)]
    B[(Bitácora<br/>data/bitacora.json)]

    CLI --> V & A & S
    APP -->|IPC| V & A & S
    MCPCLI --> MCP
    MCP --> V & A & S
    O -->|despierta| V & A
    V --> P
    A --> P
    A --> R
    S --> P
    S --> F
    V --> B
    A --> B
```

## Los agentes

### 👁️ Vigía
Revisa el cierre del día de la watchlist (ASML, TSMC, SK Hynix, Applied
Materials, Lam Research, KLA, Entegris y Linde). **Solo alerta si alguna se
movió ±3% o más.** Si el día estuvo tranquilo, silencio y una línea en la
bitácora.

```mermaid
sequenceDiagram
    participant O as Orquestador
    participant V as Vigía
    participant Y as Yahoo Finance
    O->>V: lunes a viernes 17:05
    V->>Y: pide cierres de la watchlist
    Y-->>V: precios y fechas de cierre
    V->>V: calcula cambio del día
    alt alguna se movió ±3% o más
        V-->>O: ⚠️ alerta con precios y porcentajes
    else día tranquilo
        V-->>O: silencio (solo bitácora)
    end
```

### 📊 Analista
Cada domingo resume la semana de cada empresa y revisa el **registro de
práctica**: ideas probadas con $50,000 MXN ficticios, cada una con razón,
monto y fecha de revisión.

### ₿ Simulador de futuros
Posiciones ficticias long y short sobre BTC con apalancamiento x3 y $10,000
MXN virtuales. Cada 1% del precio es 3% del monto; si se mueve ~33% en
contra, la posición se **liquida**. Sin cuenta de Binance ni credenciales:
usa el precio público.

## Servidor MCP

Los agentes también viven como herramientas MCP, para que un asistente de IA
los llame directamente:

| Herramienta | Qué hace |
|---|---|
| `vigia_revisar` | Reporte del Vigía (alertas ±3%) |
| `analista_resumen` | Resumen semanal + práctica |
| `simulador_estado` | Posiciones ficticias de BTC |
| `precios_obtener` | Precio, cambio del día y de la semana de un símbolo |
| `watchlist_ver` | Empresas vigiladas y umbral |

Configuración en tu cliente MCP (Claude Code, Devin, Cursor…):

```json
{
  "mcpServers": {
    "sentinel-picks-and-shovels": {
      "command": "node",
      "args": ["/ruta/al/proyecto/dist/src/mcp/servidor.js"]
    }
  }
}
```

## Uso

Requiere Node.js 18 o superior. Los mismos comandos funcionan en
Windows, macOS y Linux.

```bash
npm install          # instala TypeScript, Electron y el SDK de MCP
npm run build        # compila TypeScript a dist/

npm run vigia        # revisa la watchlist y alerta si algo cruzó ±3%
npm run analista     # resumen semanal + revisión de la práctica
npm run simulador    # cómo van las posiciones ficticias de BTC
npm run simulador -- abrir long    # abre posición ficticia long hoy
npm run orquestador  # horarios automáticos (Vigía y Analista)
npm run mcp          # servidor MCP por stdio
npm run app          # ventana de escritorio Electron
```

## Estructura

```
sentinel-picks-and-shovels/
├── config/
│   └── watchlist.json           # empresas, umbral, capital ficticio
├── data/
│   ├── registro-practica.json   # ideas en papel (acciones)
│   ├── simulacion-futuros.json  # posiciones ficticias (BTC)
│   └── bitacora.json            # historial de turnos (se genera solo)
├── docs/
│   └── VISION.md                # brújula: chat con IA, seguridad, brokers
├── scripts/
│   └── copiar-html.mjs          # copia el HTML a dist/ (multiplataforma)
├── electron/
│   ├── main.ts                  # proceso principal + IPC a los agentes
│   ├── preload.ts               # puente seguro (contextIsolation)
│   └── renderer/
│       ├── index.html           # interfaz negro y dorado
│       └── renderer.ts          # lógica de la interfaz
└── src/
    ├── orquestador.ts           # comandante: horarios de cada agente
    ├── chat.ts                  # cerebro del chat local (sin IA todavía)
    ├── agents/
    │   ├── vigia.ts
    │   ├── analista.ts
    │   └── simulador.ts
    ├── mcp/
    │   └── servidor.ts          # herramientas MCP
    └── lib/
        ├── tipos.ts             # tipos compartidos
        ├── config.ts            # carga de configuración
        ├── precios.ts           # fuente de precios (Yahoo Finance)
        └── registro.ts          # lectura/escritura de los JSON
```

## Reglas del equipo

1. Nunca recomendar comprar o vender; esto es investigación y práctica.
2. Nunca inventar precios: cada precio lleva su fecha de cierre y fuente.
3. Las ideas se prueban primero en el registro de práctica, con costo
   ficticio de 0.3% por operación para parecerse a la realidad.
4. Se cuentan también las ideas que salen mal. Si solo contamos las buenas,
   nos engañamos solos.
5. Ningún agente toca dinero real ni pide credenciales de ninguna cuenta.

## Ideas para evolucionar

- Alertas por Telegram o WhatsApp cuando el Vigía detecte un movimiento.
- Noticias del sector junto a cada alerta.
- Más agentes: materias primas, ETFs, Cetes.
- Gráficas en la ventana de Electron.
