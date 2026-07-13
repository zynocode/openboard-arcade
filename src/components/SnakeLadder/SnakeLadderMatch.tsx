import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { SLPlayer, SLEvent } from '../../hooks/useSnakeLadder';
import type { BoardTheme } from './boardThemes';
import { SnakeLadderBoard } from './SnakeLadderBoard';
import { SLDice3D } from './SLDice3D';
import { useAudio } from '../../audio/useAudio';
import { SLToken } from './SLToken';
import { FireworksCanvas } from './FireworksCanvas';

interface Props {
  players: SLPlayer[];
  currentTurn: number;
  diceValue: number | null;
  isRolling: boolean;
  lastEvent: SLEvent | null;
  theme: BoardTheme;
  animatingPlayerId: number | null;
  animatingDirection: 'left' | 'right';
  animatingSpeed: 'slow' | 'fast';
  boardSize: number;
  onRoll: () => void;
  onQuit: () => void;
  onPlayAgain: () => void;
  isOver: boolean;
}

const medalFor = (rank: number) => ['🥇', '🥈', '🥉', '🏅'][Math.min(rank - 1, 3)];

export const SnakeLadderMatch: React.FC<Props> = ({
  players, currentTurn, diceValue, isRolling, lastEvent, theme,
  animatingPlayerId, animatingDirection, animatingSpeed, boardSize, onRoll, onQuit, onPlayAgain, isOver,
}) => {
  const { play } = useAudio();
  const [toastEvent, setToastEvent] = useState<SLEvent | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevRolling = useRef(false);

  // Dice roll sound
  useEffect(() => {
    if (isRolling && !prevRolling.current) {
      play('diceRoll', { interrupt: true });
    }
    prevRolling.current = isRolling;
  }, [isRolling, play]);

  // Handle game over or win sound + toast events
  useEffect(() => {
    if (!lastEvent || lastEvent.type === 'normal') return;
    if (lastEvent.type === 'win') {
      play('gameWin');
    }
    // Set notification toast
    setToastEvent(lastEvent);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastEvent(null), 3200);
  }, [lastEvent, play]);

  const activePlayer = players[currentTurn];
  const canRoll = !!activePlayer && !activePlayer.isBot && !activePlayer.finished && !isOver && !isRolling && animatingPlayerId === null;

  const handleRoll = useCallback(() => {
    play('buttonClick');
    onRoll();
  }, [play, onRoll]);

  const sortedByRank = [...players].sort((a, b) => {
    if (a.finished && b.finished) return a.rank - b.rank;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.position - a.position;
  });

  const toastBg = toastEvent?.type === 'snake'
    ? `${theme.snakeStroke}ee`
    : toastEvent?.type === 'ladder'
    ? `${theme.ladderStroke}ee`
    : 'rgba(168,85,247,0.92)';

  return (
    <div style={{
      minHeight: '100vh', width: '100%',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '16px 12px', boxSizing: 'border-box',
      fontFamily: "'Outfit', sans-serif", color: '#f1f5f9', position: 'relative',
    }}>
      {/* Top bar */}
      <div style={{
        width: '100%', maxWidth: 920, display: 'flex',
        alignItems: 'center', justifyContent: 'space-between', marginBottom: 16,
      }}>
        <button onClick={onQuit} style={{
          background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 8, color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: 600,
          fontFamily: "'Outfit', sans-serif", cursor: 'pointer', padding: '7px 14px',
        }}>
          ← Quit
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 800 }}>
          <span style={{ fontSize: 20 }}>{theme.icon}</span>
          Snake & Ladder
          <span style={{
            fontSize: 10, padding: '2px 8px', borderRadius: 10,
            background: `${theme.svgGlowColor}22`,
            border: `1px solid ${theme.svgGlowColor}44`,
            color: theme.svgGlowColor, fontWeight: 700,
          }}>
            {theme.name}
          </span>
        </div>
        <div style={{ width: 80 }} />
      </div>

      {/* Main: board + sidebar */}
      <div style={{
        width: '100%', maxWidth: 920,
        display: 'flex', flexWrap: 'wrap', gap: 20,
        alignItems: 'flex-start', justifyContent: 'center',
      }}>
        <SnakeLadderBoard
          players={players}
          currentTurn={currentTurn}
          boardSize={boardSize}
          theme={theme}
          animatingPlayerId={animatingPlayerId}
          animatingDirection={animatingDirection}
          animatingSpeed={animatingSpeed}
        />

        {/* Sidebar */}
        <div style={{ flex: '1 1 220px', maxWidth: 280, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Dice panel */}
          {!isOver && activePlayer && (
            <div style={{
              background: 'rgba(255,255,255,0.04)',
              border: `1px solid ${activePlayer.colorHex}40`,
              borderRadius: 14, padding: '20px 16px',
              backdropFilter: 'blur(8px)',
              boxShadow: `0 0 24px ${activePlayer.colorHex}18`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
            }}>
              {/* Turn info */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>
                  {canRoll ? 'Your Turn' : isRolling ? 'Rolling…' : animatingPlayerId !== null ? 'Moving goti…' : 'Waiting…'}
                </div>
                <div style={{
                  fontSize: 14, fontWeight: 700, color: '#fff',
                  padding: '3px 14px', borderRadius: 20,
                  background: `${activePlayer.colorHex}25`,
                  border: `1px solid ${activePlayer.colorHex}50`,
                  display: 'inline-block',
                }}>
                  {activePlayer.name}{activePlayer.isBot ? ' 🤖' : ''}
                </div>
              </div>

              {/* 3D Dice */}
              <SLDice3D
                value={diceValue}
                isRolling={isRolling}
                canRoll={canRoll}
                onRoll={handleRoll}
                colorHex={activePlayer.colorHex}
                size={72}
              />

              {/* Roll button */}
              <button
                onClick={canRoll ? handleRoll : undefined}
                disabled={!canRoll || isRolling}
                style={{
                  padding: '10px 32px', borderRadius: 10, border: 'none',
                  background: canRoll && !isRolling
                    ? `linear-gradient(135deg, ${activePlayer.colorHex}, ${activePlayer.colorHex}bb)`
                    : 'rgba(255,255,255,0.06)',
                  color: canRoll && !isRolling ? '#fff' : 'rgba(255,255,255,0.3)',
                  fontSize: 14, fontWeight: 700, fontFamily: "'Outfit', sans-serif",
                  cursor: canRoll && !isRolling ? 'pointer' : 'not-allowed',
                  boxShadow: canRoll && !isRolling ? `0 4px 16px ${activePlayer.colorHex}50` : 'none',
                  transition: 'all 0.2s',
                }}>
                {isRolling ? '🎲 Rolling…' : canRoll ? '🎲 Roll Dice' : '⌛ Wait…'}
              </button>
            </div>
          )}

          {/* Scoreboard */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 14, padding: '14px 16px', backdropFilter: 'blur(8px)',
          }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 10 }}>
              Standings
            </div>
            {sortedByRank.map(p => (
              <div key={p.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '6px 8px', borderRadius: 8, marginBottom: 6,
                background: p.id === activePlayer?.id && !isOver
                  ? `${p.colorHex}18` : 'rgba(255,255,255,0.02)',
                border: p.id === activePlayer?.id && !isOver
                  ? `1px solid ${p.colorHex}40` : '1px solid transparent',
                transition: 'all 0.3s',
              }}>
                <div style={{
                  width: 24, height: 24, borderRadius: '50%', background: p.colorHex,
                  flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 800, color: '#fff', boxShadow: `0 0 8px ${p.colorHex}60`,
                }}>
                  {p.finished ? '✓' : p.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: p.finished ? 'rgba(255,255,255,0.4)' : '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.name}{p.isBot ? ' 🤖' : ''}
                  </div>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)' }}>
                    {p.finished ? `Finished ${medalFor(p.rank)}` : p.position === 0 ? 'At Start' : `Square ${p.position}`}
                  </div>
                </div>
                {p.finished && <span style={{ fontSize: 16 }}>{medalFor(p.rank)}</span>}
              </div>
            ))}
          </div>

          {/* Last event */}
          {lastEvent && (
            <div style={{
              background: lastEvent.type === 'snake' ? `${theme.snakeStroke}12`
                : lastEvent.type === 'ladder' ? `${theme.ladderStroke}12`
                : 'rgba(255,255,255,0.04)',
              border: `1px solid ${lastEvent.type === 'snake' ? theme.snakeStroke
                : lastEvent.type === 'ladder' ? theme.ladderStroke : 'rgba(255,255,255,0.08)'}30`,
              borderRadius: 10, padding: '10px 12px',
            }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.35)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Last Move
              </div>
              <div style={{ fontSize: 12, color: '#f1f5f9', lineHeight: 1.4 }}>{lastEvent.message}</div>
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toastEvent && (
        <div style={{
          position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)',
          background: toastBg, backdropFilter: 'blur(12px)',
          borderRadius: 12, padding: '12px 24px',
          color: '#fff', fontSize: 15, fontWeight: 700,
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          zIndex: 100, whiteSpace: 'nowrap',
          animation: 'slToastIn 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        }}>
          {toastEvent.message}
        </div>
      )}

      {/* Game Over overlay */}
      {isOver && (() => {
        const winner = sortedByRank[0] || players[0];
        return (
          <>
            <FireworksCanvas />
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)',
              backdropFilter: 'blur(14px)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 24,
            }}>
              <div style={{
                background: 'rgba(8,8,20,0.97)', border: `1px solid ${theme.boardBorder}`,
                borderRadius: 20, padding: '32px 40px',
                textAlign: 'center', maxWidth: 380, width: '100%',
                boxShadow: `0 0 80px ${theme.accentGlow}`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                  <span style={{ fontSize: 36 }}>🏆</span>
                  <SLToken
                    colorHex={winner.colorHex}
                    name={winner.name}
                    isAnimating={true}
                    size={80}
                    direction="right"
                    speed="fast"
                    isDancing={true}
                  />
                  <span style={{ fontSize: 36 }}>🏆</span>
                </div>
                <h2 style={{ margin: '0 0 4px', fontSize: 26, fontWeight: 800 }}>{winner.name} Wins!</h2>
            <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>Final standings</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 28 }}>
              {sortedByRank.map(p => (
                <div key={p.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', borderRadius: 10,
                  background: p.rank === 1 ? `${theme.ladderStroke}18` : 'rgba(255,255,255,0.04)',
                  border: p.rank === 1 ? `1px solid ${theme.ladderStroke}40` : '1px solid rgba(255,255,255,0.06)',
                }}>
                  <span style={{ fontSize: 22 }}>{medalFor(p.rank)}</span>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', background: p.colorHex,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, fontWeight: 700, color: '#fff',
                  }}>
                    {p.name[0].toUpperCase()}
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{p.name}{p.isBot ? ' 🤖' : ''}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>#{p.rank}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={onQuit} style={{
                flex: 1, padding: '12px 0', borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.12)',
                background: 'transparent', color: 'rgba(255,255,255,0.5)',
                fontSize: 14, fontWeight: 600, fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
              }}>
                Arena
              </button>
              <button onClick={onPlayAgain} style={{
                flex: 2, padding: '12px 0', borderRadius: 10, border: 'none',
                background: `linear-gradient(135deg, ${theme.svgGlowColor}, ${theme.snakeStroke})`,
                color: '#fff', fontSize: 14, fontWeight: 700,
                fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
                boxShadow: `0 4px 20px ${theme.accentGlow}`,
              }}>
                🔄 Play Again
              </button>
            </div>
          </div>
        </div>
      </>
    );
  })()}

      <style>{`
        @keyframes slToastIn {
          from { opacity: 0; transform: translateX(-50%) translateY(16px) scale(0.9); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};
