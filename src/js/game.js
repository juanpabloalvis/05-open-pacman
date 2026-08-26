// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame

const EXIT_COLS = [ 13, 14 ]; // columnas de la puerta de la pen
const EXIT_ROW = 11;          // primera fila fuera de la pen

const FRIGHT_FRAMES = 360;    // modo asustado: ~6 s a 60 fps
const FRIGHT_WARN = 120;      // ultimos ~2 s: parpadeo
const GHOST_BASE_POINTS = 200; // se duplica por fantasma comido en el modo

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  // Contador unico de victoria: dots (2) y pellets grandes (4).
  for ( const row of grid ) for ( const v of row ) if ( v === 2 || v === 4 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    frightTimer: 0,  // frames restantes de modo asustado
    ghostsEaten: 0,  // cadena de puntos dentro del modo actual
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      bias: g.bias,
      exiting: true, // nace en la pen: sale por ruta forzada (SPEC 02)
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot o pellet grande.
    if ( grid[ p.y ][ p.x ] === 2 || grid[ p.y ][ p.x ] === 4 ) {
      if ( grid[ p.y ][ p.x ] === 4 ) {
        // Pellet: +50 y activa modo asustado con cadena de puntos nueva.
        game.score += 50;
        game.frightTimer = FRIGHT_FRAMES;
        game.ghostsEaten = 0;
      } else {
        game.score += 10;
      }
      grid[ p.y ][ p.x ] = 0;
      game.dotsRemaining--;
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

// Direccion valida que minimiza la distancia Manhattan a Pac-Man.
function greedyDir( game, g, choices ) {
  const p = game.pacman;
  const px = Math.round( p.x );
  const py = Math.round( p.y );
  let best = choices[ 0 ];
  let bestDist = Infinity;
  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const nx = g.x + d.x;
    const ny = g.y + d.y;
    const dist = Math.abs( nx - px ) + Math.abs( ny - py );
    if ( dist < bestDist ) {
      bestDist = dist;
      best = dir;
    }
  }
  return best;
}

// Direccion forzada para salir de la pen: horizontal hacia la columna de
// puerta mas cercana y luego arriba hasta EXIT_ROW.
function exitDir( g ) {
  const tx = Math.round( g.x );
  if ( tx < EXIT_COLS[ 0 ] ) return 'right';
  if ( tx > EXIT_COLS[ EXIT_COLS.length - 1 ] ) return 'left';
  return 'up';
}

function decideGhost( game, g ) {
  const grid = game.grid;

  if ( g.exiting ) {
    if ( Math.round( g.y ) <= EXIT_ROW ) {
      // Ya esta fuera: retoma su IA normal desde este mismo cruce.
      g.exiting = false;
    } else {
      g.dir = exitDir( g );
      return;
    }
  }

  const options = Object.keys( DIRS ).filter(
    ( dir ) => dir !== OPPOSITE[ g.dir ] && canMove( grid, g.x, g.y, dir, 'ghost' )
  );
  // Sin salida (callejon): permitir el giro de 180.
  const choices = options.length ? options : [ '' + OPPOSITE[ g.dir ] ];

  if ( game.frightTimer > 0 ) {
    // Asustado: huida arcade, eleccion aleatoria sin personalidad.
    g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
  } else if ( g.kind === 'hunter' ) {
    g.dir = greedyDir( game, g, choices );
  } else if ( Math.random() < g.bias ) {
    // Random sesgado: con probabilidad bias se acerca; si no, aleatorio.
    g.dir = greedyDir( game, g, choices );
  } else {
    g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
  }
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
  wrapTunnel( g, width );
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.exiting = true; // vuelve a la pen: repite la salida inmediata
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

// Devuelve un fantasma comido a su spawn de la pen para que re-salga
// por la puerta con el mecanismo de SPEC 02.
function respawnGhost( game, i ) {
  const g = game.ghosts[ i ];
  g.x = GHOST_STARTS[ i ].x;
  g.y = GHOST_STARTS[ i ].y;
  g.dir = 'up';
  g.exiting = true;
}

function update( game ) {
  if ( game.frightTimer > 0 ) game.frightTimer--;

  movePacman( game );
  game.ghosts.forEach( ( g ) => moveGhost( game, g ) );

  for ( let i = 0; i < game.ghosts.length; i++ ) {
    const g = game.ghosts[ i ];
    if ( !collides( game.pacman, g ) ) continue;
    if ( game.frightTimer > 0 && !g.exiting ) {
      // Fantasma asustado: Pac-Man se lo come (cadena 200/400/800/1600)
      // y el fantasma reaparece en la pen sin costar vidas.
      const idx = Math.min( game.ghostsEaten, 3 );
      game.score += GHOST_BASE_POINTS * Math.pow( 2, idx );
      game.ghostsEaten++;
      respawnGhost( game, i );
      continue;
    }
    game.lives--;
    if ( game.lives <= 0 ) {
      game.state = 'lost';
      return;
    }
    resetPositions( game );
    break;
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
