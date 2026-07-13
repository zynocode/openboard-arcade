import React, { useMemo } from 'react';
import { SNAKES, LADDERS } from '../../hooks/useSnakeLadder';
import type { SLPlayer } from '../../hooks/useSnakeLadder';
import type { BoardTheme } from './boardThemes';
import { SLToken } from './SLToken';

interface Props {
  players: SLPlayer[];
  currentTurn: number;
  boardSize: number;
  theme: BoardTheme;
  animatingPlayerId: number | null;
  animatingDirection: 'left' | 'right';
  animatingSpeed: 'slow' | 'fast';
}

// Convert cell number (1-100) to grid coordinates (0-9, from bottom-left to top)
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

// Custom snake designs for realistic theme styling
const SNAKE_DESIGNS: Record<number, { bodyColor: string; patternColor: string; patternDash: string; eyeColor: string }> = {
  17: { bodyColor: '#22c55e', patternColor: '#eab308', patternDash: '6 12', eyeColor: '#ffffff' }, // Green with yellow spots
  54: { bodyColor: '#ef4444', patternColor: '#ffffff', patternDash: '4 8', eyeColor: '#ffffff' },  // Red with white spots
  62: { bodyColor: '#f59e0b', patternColor: '#ef4444', patternDash: '8 8', eyeColor: '#ffffff' },  // Orange with red stripes
  64: { bodyColor: '#a855f7', patternColor: '#facc15', patternDash: '5 12', eyeColor: '#ffffff' }, // Purple with yellow rings
  87: { bodyColor: '#06b6d4', patternColor: '#e0f7fa', patternDash: '6 8', eyeColor: '#ffffff' },  // Cyan with light cyan dots
  93: { bodyColor: '#ec4899', patternColor: '#4a044e', patternDash: '5 10', eyeColor: '#ffffff' }, // Pink with dark purple rings
  95: { bodyColor: '#84cc16', patternColor: '#1e293b', patternDash: '4 6', eyeColor: '#ffffff' },  // Lime green with dark spots
  99: { bodyColor: '#dc2626', patternColor: '#fef08a', patternDash: '8 8', eyeColor: '#ffffff' },  // Crimson with yellow bands
};

// Generates smooth sinusoidal points to represent a wavy snake body
function generateSnakePoints(hx: number, hy: number, tx: number, ty: number, cellSize: number) {
  const dx = tx - hx;
  const dy = ty - hy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  // Adapt wave count and amplitude based on length
  const cycles = Math.max(1, len / (cellSize * 1.7));
  const amp = cellSize * 0.32;
  const points: { x: number; y: number }[] = [];
  const steps = 40;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bx = hx + dx * t;
    const by = hy + dy * t;
    const envelope = Math.sin(t * Math.PI); // Smoothly tapers to 0 at ends
    const wave = Math.sin(t * cycles * Math.PI * 2) * amp * envelope;
    points.push({
      x: bx + px * wave,
      y: by + py * wave,
    });
  }
  return points;
}

export const SnakeLadderBoard: React.FC<Props> = ({ players, currentTurn, boardSize, theme, animatingPlayerId, animatingDirection, animatingSpeed }) => {
  // Thick borders look like a real physical board frame
  const borderSize = Math.max(8, boardSize * 0.024);
  const gridAreaSize = boardSize - borderSize * 2;
  const cellSize = gridAreaSize / 10;

  const cells = useMemo(() => Array.from({ length: 100 }, (_, i) => {
    const sq = i + 1;
    const { gridCol, gridRow } = squareToGrid(sq);
    const boardRow = Math.floor(i / 10);
    const isDark = (boardRow + (i % 10)) % 2 === 0;
    return {
      sq, gridCol, gridRow, isDark,
      isSnakeHead: SNAKES[sq] !== undefined,
      isLadderBottom: LADDERS[sq] !== undefined,
    };
  }), []);

  // Compute wavy points and properties for all snakes
  const snakesData = useMemo(() => Object.entries(SNAKES).map(([h, t]) => {
    const head = Number(h);
    const { x: hx, y: hy } = squareToXY(head, cellSize);
    const { x: tx, y: ty } = squareToXY(t, cellSize);
    const points = generateSnakePoints(hx, hy, tx, ty, cellSize);
    
    // Smooth path string
    let pathStr = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      pathStr += ` L ${points[i].x} ${points[i].y}`;
    }

    // Direction angle at neck (first few points of the curve)
    const angle = Math.atan2(points[0].y - points[4].y, points[0].x - points[4].x);

    // Determine colors (custom colored snakes for Classic/Jungle, themed neon/space colors for others)
    const design = SNAKE_DESIGNS[head] || { bodyColor: theme.snakeStroke, patternColor: '#ffffff', patternDash: '6 12', eyeColor: '#ffffff' };
    const bodyColor = (theme.id === 'classic' || theme.id === 'jungle') ? design.bodyColor : theme.snakeStroke;
    const patternColor = (theme.id === 'classic' || theme.id === 'jungle') ? design.patternColor : `${theme.boardBg}`;

    return { head, tail: t, hx, hy, tx, ty, pathStr, angle, bodyColor, patternColor, patternDash: design.patternDash };
  }), [cellSize, theme]);

  // Compute points and structures for ladders
  const laddersData = useMemo(() => Object.entries(LADDERS).map(([b, t]) => {
    const bottom = Number(b);
    const { x: bx, y: by } = squareToXY(bottom, cellSize);
    const { x: tx, y: ty } = squareToXY(t, cellSize);
    
    const dx = tx - bx;
    const dy = ty - by;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;

    const width = cellSize * 0.16; // Half width of ladder
    const numRungs = Math.max(3, Math.floor(len / 24));
    
    const rungs = [];
    for (let i = 1; i < numRungs; i++) {
      const f = i / numRungs;
      const cx = bx + dx * f;
      const cy = by + dy * f;
      rungs.push({
        x1: cx + px * width, y1: cy + py * width,
        x2: cx - px * width, y2: cy - py * width,
        cx, cy
      });
    }

    return {
      bottom, top: t, bx, by, tx, ty, px, py, width, rungs
    };
  }), [cellSize]);

  const tokensBySq = useMemo(() => {
    const map: Record<number, SLPlayer[]> = {};
    for (const p of players) {
      if (animatingPlayerId !== null && animatingPlayerId === p.id) {
        continue;
      }
      if (p.position > 0) {
        if (!map[p.position]) map[p.position] = [];
        map[p.position].push(p);
      }
    }
    return map;
  }, [players, animatingPlayerId]);

  const activeId = players[currentTurn]?.id;
  const tokenR = Math.max(16, cellSize * 0.38);
  const spreadMultiplier = 0.38;
  const themeId = theme.id;

  return (
    <div style={{
      position: 'relative',
      width: boardSize, height: boardSize,
      borderRadius: 16, overflow: 'hidden', flexShrink: 0,
      border: `${borderSize}px solid ${theme.boardBorder}`,
      boxShadow: `0 24px 64px rgba(0,0,0,0.6), 0 0 100px ${theme.accentGlow}`,
      background: theme.boardBg,
      boxSizing: 'border-box',
    }}>
      {/* Inner grid area */}
      <div style={{
        position: 'relative',
        width: gridAreaSize, height: gridAreaSize,
      }}>
        {/* Grid cells */}
        {cells.map(({ sq, gridCol, gridRow, isDark }) => {
          let bg = isDark ? theme.cellDark : theme.cellLight;

          const isWinSquare = sq === 100;
          return (
            <div key={sq} style={{
              position: 'absolute',
              left: gridCol * cellSize, top: gridRow * cellSize,
              width: cellSize, height: cellSize,
              background: bg,
              border: '1px solid rgba(0,0,0,0.06)',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {isWinSquare ? (
                // Beautiful gold trophy for square 100
                <span style={{
                  fontSize: cellSize * 0.58,
                  userSelect: 'none',
                  filter: `drop-shadow(0 2px 4px rgba(0,0,0,0.25))`,
                }}>
                  🏆
                </span>
              ) : (
                // Cell number centered and clean
                <span style={{
                  fontSize: Math.max(11, cellSize * 0.32),
                  fontFamily: "'Outfit', sans-serif",
                  fontWeight: 800,
                  color: isDark ? theme.cellDarkText : theme.cellLightText,
                  opacity: 0.85,
                  userSelect: 'none',
                }}>
                  {sq}
                </span>
              )}
            </div>
          );
        })}

        {/* SVG: Snakes & Ladders */}
        <svg
          width={gridAreaSize} height={gridAreaSize}
          style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 5 }}
        >
          <defs>
            <filter id={`glow-${themeId}`}>
              <feGaussianBlur stdDeviation={themeId === 'neon' ? '3' : '1.5'} result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Draw Ladders */}
          {laddersData.map(({ bottom, bx, by, tx, ty, px, py, width, rungs }) => (
            <g key={`l-${bottom}`} filter={themeId === 'neon' || themeId === 'space' ? `url(#glow-${themeId})` : undefined}>
              {/* Outer Rails (3D Drop Shadow effect) */}
              <line x1={bx + px * width + 2} y1={by + py * width + 2} x2={tx + px * width + 2} y2={ty + py * width + 2}
                stroke="rgba(0,0,0,0.25)" strokeWidth={cellSize * 0.12} strokeLinecap="round" />
              <line x1={bx - px * width + 2} y1={by - py * width + 2} x2={tx - px * width + 2} y2={ty - py * width + 2}
                stroke="rgba(0,0,0,0.25)" strokeWidth={cellSize * 0.12} strokeLinecap="round" />

              {/* Main wood/steel rails */}
              <line x1={bx + px * width} y1={by + py * width} x2={tx + px * width} y2={ty + py * width}
                stroke={theme.ladderStroke} strokeWidth={cellSize * 0.1} strokeLinecap="round" />
              <line x1={bx - px * width} y1={by - py * width} x2={tx - px * width} y2={ty - py * width}
                stroke={theme.ladderStroke} strokeWidth={cellSize * 0.1} strokeLinecap="round" />

              {/* Inner highlight for wood texture */}
              {themeId === 'classic' && (
                <>
                  <line x1={bx + px * width} y1={by + py * width} x2={tx + px * width} y2={ty + py * width}
                    stroke="#A77B58" strokeWidth={cellSize * 0.03} strokeLinecap="round" />
                  <line x1={bx - px * width} y1={by - py * width} x2={tx - px * width} y2={ty - py * width}
                    stroke="#A77B58" strokeWidth={cellSize * 0.03} strokeLinecap="round" />
                </>
              )}

              {/* Rungs */}
              {rungs.map((r, i) => (
                <g key={i}>
                  {/* Rung line */}
                  <line x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2}
                    stroke={theme.ladderStroke} strokeWidth={cellSize * 0.08} strokeLinecap="round" />
                  {/* Inner rung highlight */}
                  <line x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2}
                    stroke={theme.ladderRung} strokeWidth={cellSize * 0.03} strokeLinecap="round" />
                  
                  {/* Capping bolts */}
                  <circle cx={r.x1} cy={r.y1} r={1.5} fill={themeId === 'classic' ? '#d1d5db' : theme.ladderRung} />
                  <circle cx={r.x2} cy={r.y2} r={1.5} fill={themeId === 'classic' ? '#d1d5db' : theme.ladderRung} />
                </g>
              ))}
            </g>
          ))}

          {/* Draw Snakes */}
          {snakesData.map(({ head, pathStr, angle, hx, hy, bodyColor, patternColor, patternDash }) => (
            <g key={`s-${head}`} filter={themeId === 'neon' || themeId === 'space' ? `url(#glow-${themeId})` : undefined}>
              {/* Snake Shadow */}
              <path d={pathStr} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth={cellSize * 0.26} strokeLinecap="round" />

              {/* Snake Main Body */}
              <path d={pathStr} fill="none" stroke={bodyColor} strokeWidth={cellSize * 0.24} strokeLinecap="round" strokeLinejoin="round" />

              {/* Decorative patterns / rings */}
              <path d={pathStr} fill="none" stroke={patternColor} strokeWidth={cellSize * 0.12} strokeLinecap="round" strokeDasharray={patternDash} />

              {/* Oriented Cartoon Snake Head */}
              <g transform={`translate(${hx}, ${hy}) rotate(${(angle * 180) / Math.PI})`}>
                {/* Tongue */}
                <path d="M 0 0 L 16 0 M 16 0 L 19 -3 M 16 0 L 19 3" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                {/* Rounded head shape */}
                <ellipse cx="2" cy="0" rx={cellSize * 0.19} ry={cellSize * 0.14} fill={bodyColor} />
                {/* Eyes */}
                <circle cx={cellSize * 0.09} cy={-cellSize * 0.06} r={cellSize * 0.045} fill="white" />
                <circle cx={cellSize * 0.09} cy={-cellSize * 0.06} r={cellSize * 0.02} fill="black" />
                <circle cx={cellSize * 0.09} cy={cellSize * 0.06} r={cellSize * 0.045} fill="white" />
                <circle cx={cellSize * 0.09} cy={cellSize * 0.06} r={cellSize * 0.02} fill="black" />
              </g>
            </g>
          ))}
        </svg>

        {/* Player tokens */}
        {Object.entries(tokensBySq).map(([sqStr, onSq]) => {
          const sq = Number(sqStr);
          const { x, y } = squareToXY(sq, cellSize);
          return onSq.map((player, i) => {
            const count = onSq.length;
            const angle = count > 1 ? (i / count) * 2 * Math.PI - Math.PI / 2 : 0;
            const spread = count > 1 ? tokenR * spreadMultiplier : 0;
            const ox = spread * Math.cos(angle);
            const oy = spread * Math.sin(angle);
            const isActive = player.id === activeId;
            const row = Math.floor((player.position - 1) / 10);
            const isLeftToRight = row % 2 === 0;
            const restingDirection = isLeftToRight ? 'right' : 'left';
            return (
              <div key={player.id} style={{
                position: 'absolute',
                left: x + ox - tokenR, top: y + oy - tokenR,
                width: tokenR * 2, height: tokenR * 2,
                zIndex: 20,
                transition: 'left 0.55s cubic-bezier(0.34,1.56,0.64,1), top 0.55s cubic-bezier(0.34,1.56,0.64,1)',
                transform: `scale(${isActive ? 1.2 : 1})`,
                boxShadow: isActive ? `0 0 16px ${player.colorHex}bc` : undefined,
                borderRadius: '50%',
              }}>
                <SLToken
                  colorHex={player.colorHex}
                  name={player.name}
                  isAnimating={false}
                  size={tokenR * 2}
                  direction={restingDirection}
                  speed="slow"
                />
              </div>
            );
          });
        })}

        {/* Separately render the active animating goti driven by direct DOM styling */}
        {animatingPlayerId !== null && (() => {
          const player = players.find(p => p.id === animatingPlayerId);
          if (!player) return null;
          return (
            <div
              id="sl-animating-token"
              style={{
                position: 'absolute',
                left: 0, top: 0,
                width: tokenR * 2, height: tokenR * 2,
                marginLeft: -tokenR, marginTop: -tokenR,
                zIndex: 35,
                transform: 'translate3d(0, 0, 0) scale(1.22)',
                pointerEvents: 'none',
                willChange: 'transform',
              }}
            >
              <SLToken
                colorHex={player.colorHex}
                name={player.name}
                isAnimating={true}
                size={tokenR * 2}
                direction={animatingDirection}
                speed={animatingSpeed}
              />
            </div>
          );
        })()}
      </div>
    </div>
  );
};
