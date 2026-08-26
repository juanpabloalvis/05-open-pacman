# SPEC 03 — Power pellets y modo asustado

> **Estado:** Borrador
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-08-26
> **Objetivo:** Que 4 pellets grandes en las esquinas activen 6 segundos de modo asustado, donde los fantasmas azules huyen al azar y pueden ser comidos por puntos crecientes.

## Alcance

**Incluye:**

- Nuevo tile `'o'` → valor 4 (pellet) en `maze.js`, colocado en las posiciones clásicas: (1,3), (26,3), (1,23), (26,23).
- Comer pellet: +50 puntos, activa `frightTimer = 360` frames (~6 s) y reinicia la cadena `ghostsEaten`.
- Fantasmas asustados (`frightTimer > 0`): IA aleatoria forzada (ignora hunter/bias), color azul `#2121de`, parpadeo azul/blanco en los últimos 120 frames.
- Comer fantasma asustado: 200·2ⁿ (200/400/800/1600, tope), el fantasma reaparece en su spawn de la pen con `exiting = true` (reutiliza SPEC 02).
- Victoria exige comer dots **y** los 4 pellets (contador único).

**Fuera de alcance:**

- Estado “ojos” viajando de vuelta al pen.
- Reversión de dirección al activarse el modo.
- Ralentización de fantasmas asustados.
- Puntuación flotante en pantalla, scatter/chase, timers escalonados.

## Modelo de datos

```js
// maze.js — 'o' se parsea a 4 (pellet); 4 celdas '.' cambian a 'o'
// game.js — nuevos campos y constantes
const FRIGHT_FRAMES = 360;   // 6 s a 60 fps
const GHOST_BASE_POINTS = 200;
game.frightTimer = 0;        // frames restantes de modo asustado
game.ghostsEaten = 0;        // cadena dentro del modo actual (tope índice 3)
// dotsRemaining pasa a contar v===2 y v===4 (única fuente de verdad de victoria)
```

## Plan de implementación

1. `maze.js`: `'o' → 4` en `parseTile()` y cambiar 4 celdas a `'o'` en filas 3 y 23. Verificación: la página abre sin errores.
2. `render.js`: dibujar `v === 4` como círculo grande (radio ~7) en `drawDots()`. Verificación: se ven los 4 pellets grandes en las esquinas.
3. `game.js`: comer pellet (+50, `frightTimer = FRIGHT_FRAMES`, `ghostsEaten = 0`) y `dotsRemaining` cuenta también pellets. Verificación: pellet suma y desaparece; GANASTE solo al vaciar todo.
4. `game.js`: decremento/expiración del timer; en `decideGhost()` rama asustada = elección aleatoria; en colisiones, si asustado → puntos duplicados y respawn en pen con `exiting = true` (sin perder vida). Verificación: cazar 4 fantasmas en un modo da 200/400/800/1600; expirado, vuelven a matar.
5. `render.js`: fantasmas azules cuando `frightTimer > 0`, parpadeando cada ~10 frames en los últimos 120. Verificación visual completa de la partida.

## Criterios de aceptación

- [ ] Hay exactamente 4 pellets grandes en (1,3), (26,3), (1,23), (26,23).
- [ ] Comer un pellet suma 50 y activa ~6 s de modo asustado.
- [ ] Asustados: azules, movimiento aleatorio, comibles sin perder vida, 200/400/800/1600.
- [ ] El fantasma comido reaparece en la pen y sale otra vez por la puerta (SPEC 02).
- [ ] En los últimos ~2 s parpadean; al terminar retoman hunter/sesgos y el contacto vuelve a restar vida.
- [ ] Un segundo pellet reinicia duración y cadena de puntos.
- [ ] GANASTE aparece solo tras comer todos los dots y los 4 pellets.
- [ ] Sin errores en consola; vidas y PERDISTE intactos.

## Decisiones

- **Sí:** tile 4 con contador único de victoria (menos estados, una sola condición de fin).
- **Sí:** reaprovechar `exiting` de SPEC 02 para el respawn del comido (cero código de rutas nuevo).
- **Sí:** IA aleatoria forzada durante el asustado (arcade; da chance real de contraatacar).
- **No:** estado “ojos” (más fiel pero costoso; spec futuro si se desea).
- **No:** reversión de dirección al activar el modo (el cambio de color ya da feedback).
- **No:** velocidad distinta para asustados (velocidades por fantasma ya quedaron fuera en SPEC 01).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Varios fantasmas sobre Pac-Man el mismo frame | La colisión se evalúa por fantasma: cada asustado se come independientemente antes de la rama letal |
| Contar mal los pellets rompe la victoria | El contador se inicializa barriendo el grid (`v===2 || v===4`) igual que hoy hace con dots |

## Lo que **no** está en este spec

- Ojos que regresan, reversión de dirección, velocidades especiales, puntuación flotante.

Cada uno, si aterriza, va en su propio spec.
