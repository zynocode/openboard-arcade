import React, { useState } from 'react';
import { PLAYER_COLOR_OPTIONS } from '../../hooks/useSnakeLadder';
import type { SLPlayer, SLDifficulty } from '../../hooks/useSnakeLadder';
import { BOARD_THEMES, DEFAULT_THEME } from './boardThemes';
import type { BoardTheme } from './boardThemes';

interface Props {
  onStartGame: (players: Omit<SLPlayer, 'position' | 'finished' | 'rank'>[], theme: BoardTheme) => void;
  onBackToArena: () => void;
}

const DEFAULT_NAMES = ['Player 1', 'Player 2', 'Bot 3', 'Bot 4'];
const DEFAULT_COLORS = ['#a855f7', '#22c55e', '#f59e0b', '#ef4444'];

interface PlayerConfig {
  id: number; name: string; colorHex: string;
  isBot: boolean; difficulty: SLDifficulty;
}

export const SnakeLadderLobby: React.FC<Props> = ({ onStartGame, onBackToArena }) => {
  const [playerCount, setPlayerCount] = useState(2);
  const [selectedTheme, setSelectedTheme] = useState<BoardTheme>(DEFAULT_THEME);
  const [configs, setConfigs] = useState<PlayerConfig[]>(
    Array.from({ length: 4 }, (_, i) => ({
      id: i, name: DEFAULT_NAMES[i], colorHex: DEFAULT_COLORS[i],
      isBot: i >= 2, difficulty: 'medium' as SLDifficulty,
    }))
  );

  const updateConfig = (idx: number, patch: Partial<PlayerConfig>) =>
    setConfigs(prev => prev.map((c, i) => i === idx ? { ...c, ...patch } : c));

  const handleStart = () => onStartGame(configs.slice(0, playerCount), selectedTheme);

  const inputStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 8, color: '#f1f5f9', fontSize: 13,
    fontFamily: "'Outfit', sans-serif", padding: '6px 10px',
    outline: 'none', width: '100%', boxSizing: 'border-box',
  };

  return (
    <div style={{
      minHeight: '100vh', width: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px 16px', boxSizing: 'border-box',
      fontFamily: "'Outfit', sans-serif", color: '#f1f5f9',
    }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div style={{ fontSize: 44, marginBottom: 8 }}>🎯</div>
        <h1 style={{
          margin: 0, fontSize: 30, fontWeight: 800,
          background: 'linear-gradient(135deg, #22c55e, #a855f7)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.02em',
        }}>Snake & Ladder</h1>
        <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>
          Classic dice adventure — luck decides all!
        </p>
      </div>

      <div style={{
        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, padding: 24, width: '100%', maxWidth: 540,
        backdropFilter: 'blur(12px)', boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
        display: 'flex', flexDirection: 'column', gap: 22,
      }}>
        {/* Board Theme */}
        <div>
          <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
            Board Theme
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            {BOARD_THEMES.map(t => (
              <button
                key={t.id}
                onClick={() => setSelectedTheme(t)}
                title={t.name}
                style={{
                  flex: 1, padding: '10px 4px', borderRadius: 10, border: 'none',
                  background: selectedTheme.id === t.id
                    ? `linear-gradient(135deg, ${t.snakeStroke}55, ${t.ladderStroke}55)`
                    : 'rgba(255,255,255,0.05)',
                  outline: selectedTheme.id === t.id ? `2px solid ${t.svgGlowColor}` : 'none',
                  outlineOffset: 2,
                  cursor: 'pointer', transition: 'all 0.2s',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                }}
              >
                <span style={{ fontSize: 20 }}>{t.icon}</span>
                <span style={{
                  fontSize: 10, fontWeight: 700,
                  color: selectedTheme.id === t.id ? '#fff' : 'rgba(255,255,255,0.4)',
                  fontFamily: "'Outfit', sans-serif",
                }}>
                  {t.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Player count */}
        <div>
          <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
            Number of Players
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[2, 3, 4].map(n => (
              <button key={n} onClick={() => setPlayerCount(n)} style={{
                flex: 1, padding: '10px 0', borderRadius: 10, border: 'none',
                background: playerCount === n
                  ? `linear-gradient(135deg, ${selectedTheme.svgGlowColor}, ${selectedTheme.snakeStroke})`
                  : 'rgba(255,255,255,0.06)',
                color: playerCount === n ? '#fff' : 'rgba(255,255,255,0.5)',
                fontSize: 16, fontWeight: 700,
                fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
                boxShadow: playerCount === n ? `0 4px 16px ${selectedTheme.svgGlowColor}40` : 'none',
                transition: 'all 0.2s',
              }}>
                {n}P
              </button>
            ))}
          </div>
        </div>

        {/* Player configs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {configs.slice(0, playerCount).map((cfg, idx) => (
            <div key={idx} style={{
              background: 'rgba(255,255,255,0.03)',
              border: `1px solid ${cfg.colorHex}30`, borderRadius: 10, padding: '12px 14px',
              display: 'flex', flexDirection: 'column', gap: 10,
            }}>
              {/* Row 1: color + name + bot toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                  {PLAYER_COLOR_OPTIONS.map(opt => (
                    <button key={opt.hex} onClick={() => updateConfig(idx, { colorHex: opt.hex })} title={opt.label}
                      style={{
                        width: 20, height: 20, borderRadius: '50%',
                        background: opt.hex, border: 'none', cursor: 'pointer',
                        outline: cfg.colorHex === opt.hex ? '2px solid white' : '2px solid transparent',
                        outlineOffset: 1, transition: 'outline 0.15s', flexShrink: 0,
                      }}
                    />
                  ))}
                </div>
                <input value={cfg.name} maxLength={14}
                  onChange={e => updateConfig(idx, { name: e.target.value })}
                  style={{ ...inputStyle, flex: 1 }}
                  placeholder={DEFAULT_NAMES[idx]}
                />
                <button onClick={() => updateConfig(idx, { isBot: !cfg.isBot })}
                  style={{
                    padding: '5px 10px', borderRadius: 8,
                    background: cfg.isBot ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
                    color: cfg.isBot ? '#fca5a5' : '#86efac',
                    fontSize: 11, fontWeight: 700,
                    fontFamily: "'Outfit', sans-serif", cursor: 'pointer', flexShrink: 0,
                    border: `1px solid ${cfg.isBot ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}`,
                  }}>
                  {cfg.isBot ? '🤖 BOT' : '👤 YOU'}
                </button>
              </div>
              {/* Difficulty row (bots only) */}
              {cfg.isBot && (
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['easy', 'medium', 'hard'] as SLDifficulty[]).map(d => (
                    <button key={d} onClick={() => updateConfig(idx, { difficulty: d })}
                      style={{
                        flex: 1, padding: '4px 0', borderRadius: 6,
                        background: cfg.difficulty === d ? `${cfg.colorHex}30` : 'rgba(255,255,255,0.04)',
                        color: cfg.difficulty === d ? cfg.colorHex : 'rgba(255,255,255,0.35)',
                        fontSize: 11, fontWeight: 600,
                        fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
                        border: `1px solid ${cfg.difficulty === d ? cfg.colorHex + '60' : 'transparent'}`,
                        transition: 'all 0.15s', textTransform: 'capitalize',
                      }}>
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onBackToArena} style={{
            padding: '12px 20px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)',
            background: 'transparent', color: 'rgba(255,255,255,0.5)',
            fontSize: 14, fontWeight: 600, fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
          }}>
            ← Back
          </button>
          <button onClick={handleStart} style={{
            flex: 1, padding: '12px 0', borderRadius: 10, border: 'none',
            background: `linear-gradient(135deg, ${selectedTheme.svgGlowColor}, ${selectedTheme.snakeStroke})`,
            color: '#fff', fontSize: 15, fontWeight: 700,
            fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
            boxShadow: `0 4px 20px ${selectedTheme.svgGlowColor}40`,
            letterSpacing: '0.03em',
          }}>
            🎯 Start Game
          </button>
        </div>
      </div>
    </div>
  );
};
