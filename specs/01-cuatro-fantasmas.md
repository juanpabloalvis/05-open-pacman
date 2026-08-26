# SPEC 01 — Cuatro fantasmas con comportamiento individual

> **Estado:** Approved
> **Depende de:** ninguna (primera spec)
> **Fecha:** 2026-08-26
> **Objetivo:** Tener 4 fantasmas en juego —uno agresivo que persigue a Pac-Man y tres aleatorios con sesgo propio hacia él—, cada uno distinguible en su conducta.

## Alcance

**Incluye:**

- Ampliar `GHOST_STARTS` a 4 fantasmas dentro de la pen, todos saliendo a la vez al iniciar cada vida.
- Fantasma agresivo: kind `'hunter'` existente (greedy por distancia Manhattan) sin cambios de lógica.
- 3 fantasmas aleatorios con sesgo distinto por fantasma: probabilidad fija de elegir la dirección que acerca a Pac-Man (0.8 / 0.5 / 0.2); si no, elección aleatoria entre las válidas.
- Colores ya existentes por índice en `render.js` (rojo, cyan, rosa, naranja); rojo = agresivo.

**Fuera de alcance (para futuros specs):**

- Power pellets y modo asustado (fantasmas comibles).
- Personalidades clásicas arcade (Blinky/Pinky/Inky/Clyde).
- Fases scatter/chase con timers.
- Velocidades distintas por fantasma (todos `GHOST_SPEED`).

## Modelo de datos

```js
// maze.js — GHOST_STARTS pasa de 2 a 4 entradas
const GHOST_STARTS = [
  { x: 12, y: 14, kind: 'hunter', bias: 1 },
  { x: 13, y: 14, kind: 'random', bias: 0.8 },
  { x: 14, y: 14, kind: 'random', bias: 0.5 },
  { x: 15, y: 14, kind: 'random', bias: 0.2 },
];
```

- Cada ghost en `createGame()` gana el campo `bias` (copiado de `g.bias`).
- `bias` solo aplica a kind `'random'`: con probabilidad `bias` elige la dirección válida que minimiza distancia Manhattan a Pac-Man; si no, aleatoria. `'hunter'` siempre greedy (código actual intacto).
- `render.js`, `main.js`, `resetPositions()`, colisiones y vidas: sin cambios.

## Plan de implementación

1. `maze.js`: ampliar `GHOST_STARTS` a las 4 entradas con `kind` y `bias`. Verificación: abrir `src/index.html`, ver 4 fantasmas dentro de la pen.
2. `game.js`: propagar `bias` al objeto ghost en `createGame()`. El juego funciona igual (el campo aún no tiene efecto).
3. `game.js`: en `decideGhost()`, extraer la selección greedy a un helper compartido y aplicarla condicionada por `Math.random() < g.bias` en los kinds `'random'`. Verificación: el rojo persigue; los otros tres muestran tendencias distintas.

## Criterios de aceptación

- [ ] Al abrir `src/index.html` hay 4 fantasmas visibles: rojo, cyan, rosa y naranja.
- [ ] El rojo reduce su distancia Manhattan a Pac-Man en cada cruce cuando existe opción que lo acerca.
- [ ] En ~30 s de partida, cyan/rosa/naranja no recorren rutas idénticas entre sí.
- [ ] El de bias 0.8 se acerca a Pac-Man claramente más que el de bias 0.2 en partidas comparables.
- [ ] Los 4 salen de la pen al empezar cada vida, incluida la posterior a perder una.
- [ ] Chocar con cualquiera de los 4 resta una vida y resetea posiciones.
- [ ] Comer todos los dots muestra GANASTE; sin errores en consola.

## Decisiones

- **Sí:** 1 agresivo + 3 random sesgados (elección del usuario; cumple "individuales" con coste mínimo).
- **No:** personalidades clásicas Blinky/Pinky/Inky/Clyde (descartadas; posible spec futuro).
- **No:** power pellets/modo asustado (spec futuro).
- **Sí:** salida simultánea de la pen, sin timers.
- **Sí:** reutilizar el greedy Manhattan existente como base del sesgo (un solo helper).
- Sesgos fijos 0.8 / 0.5 / 0.2: escalafón claro de agresividad ajustable tocando solo `maze.js`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| 4 perseguidores hacen el juego demasiado difícil | bias 0.2/0.5 mantienen azar; ajustar es editar 3 números en `maze.js` |
| Salida simultánea amontona fantasmas en la puerta (cols 13-14) | Los actores no son sólidos entre sí; solapamiento temporal solo visual |

## Lo que **no** está en este spec

- Modo asustado ni pellets grandes.
- Fases scatter/chase.
- Personalidades arcade completas.
- Velocidades por fantasma.

Cada uno, si aterriza, va en su propio spec.
