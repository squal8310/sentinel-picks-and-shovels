# Visión del producto (para construir poco a poco)

Pedido por Texcjose el 2026-12-18. No todo es para hoy: es la brújula.

## Ya construido (layout inicial)
- Menú lateral en Electron: **Dashboard**, **Chat**, **Configuración**.
- Dashboard en tiempo real: al abrir la app muestra la watchlist y se
  actualiza solo cada 60 segundos.
- Chat con micrófono (voz a texto con Web Speech API cuando el sistema lo
  permite; si no, se escribe) para preguntar "¿cómo van las acciones?".
  Hoy responde con los agentes locales (Vigía, Analista, simulador, precios).
- Configuración: qué acciones/instrumentos ver y umbral de alerta.

## Para después (tenerlo en mente)
- **Chat con modelo de IA real** conectado a las herramientas MCP del
  proyecto, conversación por voz como con Romo (hablar y que responda
  hablando, con síntesis de voz).
- **Seguridad configurable**: PIN o contraseña para abrir la app, bloqueo
  automático, qué datos se guardan y dónde.
- **Panel de APIs de brokers**: conectar llaves de API de diferentes brokers
  (GBM u otros) guardadas de forma segura en el sistema, nunca en texto
  plano ni en el repo. Primero solo lectura de precios/portafolio; operar
  dinero real queda fuera hasta que Texcjose lo decida explícitamente.
- Gráficas en vivo, alertas de escritorio, más instrumentos (ETFs, Cetes,
  materias primas).
