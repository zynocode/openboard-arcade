import React, { useCallback, useState, useEffect, useRef } from 'react';
import { useSnakeLadder, SNAKES, LADDERS } from '../../hooks/useSnakeLadder';
import type { SLPlayer } from '../../hooks/useSnakeLadder';
import { SnakeLadderLobby } from './SnakeLadderLobby';
import { SnakeLadderMatch } from './SnakeLadderMatch';
import { BOARD_THEMES } from './boardThemes';
import type { BoardTheme } from './boardThemes';
import { useAudio } from '../../audio/useAudio';

interface Props {
  onBackToArena: () => void;
}

// Convert cell number (1-100) to grid coordinates (0-9)
function squareToGrid(sq: number) {
  const idx = sq - 1;
  const boardRow = Math.floor(idx / 10);
  const colInRow = idx % 10;
  const gridCol = boardRow % 2 === 0 ? colInRow : 9 - colInRow;
  const gridRow = 9 - boardRow;
  return { gridCol, gridRow };
}

function squareToXY(sq: number, cellSize: number) {
  const { gridCol, gridRow } = squareToGrid(sq);
  return { x: gridCol * cellSize + cellSize / 2, y: gridRow * cellSize + cellSize / 2 };
}

// Generates smooth sinusoidal points to represent the wavy snake body
function generateSnakePoints(hx: number, hy: number, tx: number, ty: number, cellSize: number) {
  const dx = tx - hx;
  const dy = ty - hy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const cycles = Math.max(1, len / (cellSize * 1.7));
  const amp = cellSize * 0.32;
  const points = [];
  const steps = 40;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bx = hx + dx * t;
    const by = hy + dy * t;
    const envelope = Math.sin(t * Math.PI);
    const wave = Math.sin(t * cycles * Math.PI * 2) * amp * envelope;
    points.push({ x: bx + px * wave, y: by + py * wave });
  }
  return points;
}

const SnakeLadderGame: React.FC<Props> = ({ onBackToArena }) => {
  const { play } = useAudio();
  const [boardSize, setBoardSize] = useState(460);
  const [animatingPlayerId, setAnimatingPlayerId] = useState<number | null>(null);
  const [animatingDirection, setAnimatingDirection] = useState<'left' | 'right'>('right');
  const [animatingSpeed, setAnimatingSpeed] = useState<'slow' | 'fast'>('fast');
  const [theme, setTheme] = useState<BoardTheme>(BOARD_THEMES[0]);

  // Track the current cell size dynamically
  const borderSize = Math.max(8, boardSize * 0.024);
  const gridAreaSize = boardSize - borderSize * 2;
  const cellSize = gridAreaSize / 10;

  // Keep references to prevent stale closures in callbacks
  const cellSizeRef = useRef(cellSize);
  cellSizeRef.current = cellSize;

  // Responsive board sizing
  useEffect(() => {
    const update = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxByWidth = Math.min(vw - 32, 500);
      const maxByHeight = Math.floor(vh * 0.72);
      setBoardSize(Math.min(maxByWidth, maxByHeight, 520));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Animation executor: step-by-step walking, snake sliding, and ladder climbing
  const handleDiceRolled = useCallback((playerId: number, rollValue: number): Promise<void> => {
    return new Promise<void>((resolve) => {
      const run = async () => {
        try {
          const activeCellSize = cellSizeRef.current || 40;
          const curPlayers = playersRef.current;
          const player = curPlayers.find(p => p.id === playerId);
          if (!player) {
            return;
          }

          setAnimatingPlayerId(playerId);
          setAnimatingSpeed(rollValue >= 4 ? 'fast' : 'slow');

          const startPos = player.position;

          // 1. Calculate path cells
          const pathCells: number[] = [];
          for (let s = 1; s <= rollValue; s++) {
            let stepCell = startPos + s;
            if (stepCell > 100) {
              stepCell = 100 - (stepCell - 100); // Bounce back rule
            }
            pathCells.push(stepCell);
          }

          // 2. Step-by-step hopping (arced transitions)
          let currentPos = startPos;
          for (let i = 0; i < pathCells.length; i++) {
            const nextCell = pathCells[i];
            await new Promise<void>((hopResolve) => {
              const startXY = currentPos === 0
                ? { x: squareToXY(1, activeCellSize).x - activeCellSize * 0.8, y: squareToXY(1, activeCellSize).y + activeCellSize * 0.8 }
                : squareToXY(currentPos, activeCellSize);
              const endXY = squareToXY(nextCell, activeCellSize);
              setAnimatingDirection(endXY.x >= startXY.x ? 'right' : 'left');

              const duration = rollValue >= 4 ? 170 : 350; // Slower walk for 1-2-3 (350ms), faster run for 4-5-6 (170ms)
              const startTime = performance.now();
              play('tokenStep');

              let resolved = false;
              const safeResolve = () => {
                if (!resolved) {
                  resolved = true;
                  hopResolve();
                }
              };

              // Safety fallback in case requestAnimationFrame gets suspended (e.g. background tab)
              const fallbackTimer = setTimeout(safeResolve, duration + 120);

              const tick = () => {
                if (resolved) return;
                try {
                  const currentNow = performance.now();
                  const elapsed = currentNow - startTime;
                  let progress = Math.min(1, elapsed / duration);
                  if (isNaN(progress)) progress = 1;

                  // Interpolate linear coordinates
                  const x = startXY.x + (endXY.x - startXY.x) * progress;
                  const y = startXY.y + (endXY.y - startXY.y) * progress;

                  // Add arc bounce height
                  const bounce = activeCellSize * 0.45;
                  const arcY = y - bounce * Math.sin(progress * Math.PI);

                  const el = document.getElementById('sl-animating-token');
                  if (el) {
                    el.style.transform = `translate3d(${x}px, ${arcY}px, 0) scale(1.58)`;
                  }

                  if (progress < 1) {
                    requestAnimationFrame(tick);
                  } else {
                    clearTimeout(fallbackTimer);
                    safeResolve();
                  }
                } catch (err) {
                  console.error("Hop tick error:", err);
                  clearTimeout(fallbackTimer);
                  safeResolve();
                }
              };
              requestAnimationFrame(tick);
            });
            currentPos = nextCell;
          }

          // Briefly rest on final hop landing cell
          await new Promise(r => setTimeout(r, 180));

          // 3. Resolve Special Tiles (Snakes & Ladders)
          const finalCell = currentPos;
          if (SNAKES[finalCell] !== undefined) {
            const tailCell = SNAKES[finalCell];
            // Slide down the snake body along the exact wavy curve points
            await new Promise<void>((slideResolve) => {
              const hXY = squareToXY(finalCell, activeCellSize);
              const tXY = squareToXY(tailCell, activeCellSize);
              const points = generateSnakePoints(hXY.x, hXY.y, tXY.x, tXY.y, activeCellSize);
              setAnimatingDirection(tXY.x >= hXY.x ? 'right' : 'left');
              setAnimatingSpeed('fast'); // force fast run leg movements when sliding down snake
              
              const duration = 1800; // Slower speed so sliding is clearly visible (1.8 seconds)
              const startTime = performance.now();
              play('slSnake');

              let resolved = false;
              const safeResolve = () => {
                if (!resolved) {
                  resolved = true;
                  slideResolve();
                }
              };

              // Safety fallback
              const fallbackTimer = setTimeout(safeResolve, duration + 200);

              const tick = () => {
                if (resolved) return;
                try {
                  const currentNow = performance.now();
                  const elapsed = currentNow - startTime;
                  let progress = Math.min(1, elapsed / duration);
                  if (isNaN(progress)) progress = 1;

                  // Pick closest curve point
                  const idx = Math.min(points.length - 1, Math.floor(progress * (points.length - 1)));
                  const pt = points[idx];

                  const el = document.getElementById('sl-animating-token');
                  if (el) {
                    el.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) scale(1.58)`;
                  }

                  if (progress < 1) {
                    requestAnimationFrame(tick);
                  } else {
                    clearTimeout(fallbackTimer);
                    safeResolve();
                  }
                } catch (err) {
                  console.error("Snake slide tick error:", err);
                  clearTimeout(fallbackTimer);
                  safeResolve();
                }
              };
              requestAnimationFrame(tick);
            });
          } else if (LADDERS[finalCell] !== undefined) {
            const topCell = LADDERS[finalCell];
            // Climb straight up the ladder frame
            await new Promise<void>((climbResolve) => {
              const startXY = squareToXY(finalCell, activeCellSize);
              const endXY = squareToXY(topCell, activeCellSize);
              setAnimatingDirection(endXY.x >= startXY.x ? 'right' : 'left');
              setAnimatingSpeed('slow'); // force slower leg movements when climbing ladder
              
              const duration = 1100; // Slower climb speed (1.1 seconds)
              const startTime = performance.now();
              play('slLadder');

              let resolved = false;
              const safeResolve = () => {
                if (!resolved) {
                  resolved = true;
                  climbResolve();
                }
              };

              // Safety fallback
              const fallbackTimer = setTimeout(safeResolve, duration + 200);

              const tick = () => {
                if (resolved) return;
                try {
                  const currentNow = performance.now();
                  const elapsed = currentNow - startTime;
                  let progress = Math.min(1, elapsed / duration);
                  if (isNaN(progress)) progress = 1;

                  const x = startXY.x + (endXY.x - startXY.x) * progress;
                  const y = startXY.y + (endXY.y - startXY.y) * progress;

                  const el = document.getElementById('sl-animating-token');
                  if (el) {
                    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.58)`;
                  }

                  if (progress < 1) {
                    requestAnimationFrame(tick);
                  } else {
                    clearTimeout(fallbackTimer);
                    safeResolve();
                  }
                } catch (err) {
                  console.error("Ladder climb tick error:", err);
                  clearTimeout(fallbackTimer);
                  safeResolve();
                }
              };
              requestAnimationFrame(tick);
            });
          }

          // 4. Smooth scale down to normal size on landing
          const finalXY = squareToXY(finalCell, activeCellSize);
          await new Promise<void>((scaleDownResolve) => {
            const el = document.getElementById('sl-animating-token');
            if (!el) {
              scaleDownResolve();
              return;
            }

            const duration = 180; // ms
            const startTime = performance.now();
            const tick = () => {
              try {
                const currentNow = performance.now();
                const elapsed = currentNow - startTime;
                let progress = Math.min(1, elapsed / duration);
                if (isNaN(progress)) progress = 1;

                // Animate scale down from 1.58 to 1.0
                const currentScale = 1.58 - (1.58 - 1.0) * progress;
                el.style.transform = `translate3d(${finalXY.x}px, ${finalXY.y}px, 0) scale(${currentScale})`;

                if (progress < 1) {
                  requestAnimationFrame(tick);
                } else {
                  scaleDownResolve();
                }
              } catch {
                scaleDownResolve();
              }
            };
            requestAnimationFrame(tick);
          });
        } catch (error) {
          console.error("Snake & Ladder Movement Animation Error:", error);
        } finally {
          setAnimatingPlayerId(null);
          resolve();
        }
      };
      run();
    });
  }, [play]);

  // Hook handles rules & logic, using parent's handleDiceRolled for visual goti steps
  const {
    gamePhase, players, currentTurn, diceValue, isRolling, lastEvent,
    startGame, rollDice, resetToLobby,
  } = useSnakeLadder(handleDiceRolled);

  // Keep players in sync for the animation thread
  const playersRef = useRef<SLPlayer[]>([]);
  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  const handleStart = useCallback((configPlayers: Omit<SLPlayer, 'position' | 'finished' | 'rank'>[], selectedTheme: BoardTheme) => {
    setTheme(selectedTheme);
    startGame(configPlayers);
  }, [startGame]);

  if (gamePhase === 'lobby') {
    return (
      <SnakeLadderLobby
        onStartGame={handleStart}
        onBackToArena={onBackToArena}
      />
    );
  }

  return (
    <SnakeLadderMatch
      players={players}
      currentTurn={currentTurn}
      diceValue={diceValue}
      isRolling={isRolling}
      lastEvent={lastEvent}
      theme={theme}
      animatingPlayerId={animatingPlayerId}
      animatingDirection={animatingDirection}
      animatingSpeed={animatingSpeed}
      boardSize={boardSize}
      onRoll={rollDice}
      onQuit={onBackToArena}
      onPlayAgain={resetToLobby}
      isOver={gamePhase === 'over'}
    />
  );
};

export default SnakeLadderGame;
