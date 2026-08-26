# SPEC 02 — Salida inmediata de los fantasmas de la pen

> **Estado:** Aprobado
> **Depende de:** SPEC 01
> **Fecha:** 2026-08-26
> **Objetivo:** Que los 4 fantasmas salgan de la pen por una ruta determinista en cuanto empieza el juego (y tras cada vida), sin esperar al azar.

## Alcance

**Incluye:**

- Campo `exiting: true` en cada ghost creado por `createGame()` y re-marcado por `resetPositions()`.
- Mientras `exiting`, `decideGhost()` fuerza la ruta hacia la puerta (cols 13–14) y sube hasta la fila 11; ahí limpia el flag y retoma su IA normal (hunter/random con bias).
- Velocidad normal `GHOST_SPEED` durante toda la salida; sin timers ni escalonado.

**Fuera de alcance (para futuros specs):**

- Salidas escalonadas tipo arcade (SPEC 01 ya decidió salida simultánea).
- Cambios en `render.js`, `main.js`, `maze.js` o en colisiones/vidas.
- Puerta que se cierre, animaciones o estados visuales nuevos.

## Modelo de datos

```js
// game.js — cada ghost gana un campo booleano
{ x, y, dir, speed, kind, bias, exiting: true }
```

- No hay estructuras nuevas más allá del flag. Columnas de puerta (13, 14) como constante local `EXIT_COLS` en `game.js`; `maze.js` intacto.

## Plan de implementación

1. `game.js`: añadir `exiting: true` en `createGame()` y rama `exiting` en `decideGhost()` (si `x` redondeada no es 13/14 → avanzar horizontal hacia la más cercana; si no → `'up'`; al quedar en fila ≤ 11 limpiar flag). Verificación: abrir `src/index.html`, los 4 salen de la caja de inmediato.
2. `game.js`: re-marcar `g.exiting = true` en `resetPositions()`. Verificación: perder una vida a propósito y verlos salir otra vez al instante.

## Criterios de aceptación

- [ ] Al pulsar Start, ningún fantasma sigue dentro de la pen tras ~3 s de juego.
- [ ] Los 4 cruzan la puerta por las columnas 13–14 (ruta visible y determinista).
- [ ] Tras perder una vida, los 4 vuelven a salir de inmediato.
- [ ] Fuera de la pen, cada uno retoma su conducta de SPEC 01 (rojo persigue; sesgos 0.8/0.5/0.2).
- [ ] Sin errores en consola; GANASTE/PERDISTE siguen funcionando.

## Decisiones

- **Sí:** estado `exiting` con rumbo forzado. Determinista, coste mínimo, sin tocar el modelo de SPEC 01.
- **No:** spawnear fuera de la caja. Rompería la visual de partida y el reset por índices actual.
- **Sí:** salida también tras cada vida (`resetPositions` re-marca el flag).
- **Sí:** al quedar fuera mandan las IA normales, sin dirección inicial forzada.
- **No:** velocidad extra de escape (constante nueva innecesaria).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Fantasma sale justo sobre Pac-Man cerca de la puerta | Pac-Man inicia en (13,23), lejos de la salida; colisiones quedan igual |
| Flag `exiting` mal limpiado deja IA bloqueada en `'up'` | Se limpia exactamente al alinear en fila ≤ 11; verificado en criterio 4 |

## Lo que **no** está en este spec

- Salidas escalonadas con timers.
- Modo asustado, scatter/chase, velocidades por fantasma.

Cada uno, si aterriza, va en su propio spec.
