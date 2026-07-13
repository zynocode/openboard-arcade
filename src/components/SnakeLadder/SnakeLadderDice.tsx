import React from 'react';

interface Props {
  value: number | null;
  isRolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  playerColor: string;
  playerName: string;
}

const DOT_POSITIONS: Record<number, number[][]> = {
  1: [[1, 1]],
  2: [[0, 2], [2, 0]],
  3: [[0, 2], [1, 1], [2, 0]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]],
};

export const SnakeLadderDice: React.FC<Props> = ({
  value, isRolling, canRoll, onRoll, playerColor, playerName,
}) => {
  const dotSize = 10;
  const dieFace = value ?? 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {/* Turn label */}
      <div style={{
        fontSize: 12, fontFamily: "'Outfit', sans-serif",
        color: 'rgba(255,255,255,0.5)', fontWeight: 500, letterSpacing: '0.05em',
        textTransform: 'uppercase',
      }}>
        {canRoll ? "Your Turn" : isRolling ? "Rolling…" : "Waiting…"}
      </div>

      {/* Player name badge */}
      <div style={{
        fontSize: 14, fontFamily: "'Outfit', sans-serif",
        fontWeight: 700, color: '#fff',
        padding: '4px 14px', borderRadius: 20,
        background: `${playerColor}30`,
        border: `1px solid ${playerColor}60`,
        boxShadow: `0 0 12px ${playerColor}40`,
      }}>
        {playerName}
      </div>

      {/* Dice face */}
      <div
        onClick={canRoll && !isRolling ? onRoll : undefined}
        style={{
          width: 72, height: 72,
          borderRadius: 14,
          background: isRolling
            ? `linear-gradient(135deg, ${playerColor}40, rgba(255,255,255,0.08))`
            : 'linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.05))',
          border: `2px solid ${canRoll && !isRolling ? playerColor : 'rgba(255,255,255,0.15)'}`,
          boxShadow: canRoll && !isRolling
            ? `0 0 20px ${playerColor}60, 0 4px 12px rgba(0,0,0,0.4)`
            : '0 4px 12px rgba(0,0,0,0.4)',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(3, 1fr)',
          padding: 12,
          cursor: canRoll && !isRolling ? 'pointer' : 'default',
          transition: 'all 0.2s ease',
          animation: isRolling ? 'diceRoll 0.07s ease-in-out infinite' : 'none',
          transform: isRolling ? 'none' : canRoll ? 'scale(1)' : 'scale(0.95)',
          userSelect: 'none',
        }}
      >
        {Array.from({ length: 9 }, (_, i) => {
          const row = Math.floor(i / 3);
          const col = i % 3;
          const hasDot = value !== null && (DOT_POSITIONS[dieFace] || []).some(([r, c]) => r === row && c === col);
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {hasDot && (
                <div style={{
                  width: dotSize, height: dotSize,
                  borderRadius: '50%',
                  background: canRoll ? '#fff' : 'rgba(255,255,255,0.5)',
                  boxShadow: canRoll ? '0 1px 3px rgba(0,0,0,0.4)' : 'none',
                  transition: 'all 0.1s',
                }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Roll button */}
      <button
        onClick={canRoll && !isRolling ? onRoll : undefined}
        disabled={!canRoll || isRolling}
        style={{
          padding: '10px 28px',
          borderRadius: 10,
          border: 'none',
          background: canRoll && !isRolling
            ? `linear-gradient(135deg, ${playerColor}, ${playerColor}bb)`
            : 'rgba(255,255,255,0.06)',
          color: canRoll && !isRolling ? '#fff' : 'rgba(255,255,255,0.3)',
          fontSize: 14, fontWeight: 700,
          fontFamily: "'Outfit', sans-serif",
          cursor: canRoll && !isRolling ? 'pointer' : 'not-allowed',
          transition: 'all 0.2s',
          boxShadow: canRoll && !isRolling
            ? `0 4px 16px ${playerColor}50`
            : 'none',
          letterSpacing: '0.04em',
        }}
      >
        {isRolling ? '🎲 Rolling…' : canRoll ? '🎲 Roll Dice' : '⌛ Wait…'}
      </button>

      <style>{`
        @keyframes diceRoll {
          0%, 100% { transform: rotate(-8deg) scale(1.05); }
          50% { transform: rotate(8deg) scale(0.95); }
        }
      `}</style>
    </div>
  );
};
