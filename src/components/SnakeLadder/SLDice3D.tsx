/**
 * SLDice3D — Snake & Ladder 3D dice adapter.
 * Reuses Ludo's .dice-scene / .dice-cube / .dice-face / .dice-pip CSS classes
 * from index.css but accepts props instead of reading from gameStore.
 */
import React, { useEffect, useRef, useState } from 'react';

interface Props {
  value: number | null;
  isRolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  colorHex: string;
  size?: number; // px, default 72
}

// Face rotation to show each pip value
const FACE_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x:   0, y:   0 },
  2: { x:   0, y: -90 },
  3: { x: -90, y:   0 },
  4: { x:  90, y:   0 },
  5: { x:   0, y:  90 },
  6: { x:   0, y: 180 },
};

const VALUE_TO_FACE: Record<number, number> = {
  1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6,
};

const PIPS: Record<number, number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

function DiceFace({ value, colorHex }: { value: number; colorHex: string }) {
  const pips = PIPS[value] || [];
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gridTemplateRows: 'repeat(3, 1fr)',
      padding: '12%',
      boxSizing: 'border-box',
      gap: '3%',
    }}>
      {Array.from({ length: 9 }).map((_, i) => {
        const pos = i + 1;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {pips.includes(pos) && (
              <div
                className="dice-pip"
                style={{ '--dice-border-color': colorHex } as React.CSSProperties}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export const SLDice3D: React.FC<Props> = ({
  value, isRolling, canRoll, onRoll, colorHex, size = 72,
}) => {
  const [rotation, setRotation] = useState({ x: -20, y: 30 });
  const rotRef = useRef({ x: -20, y: 30 });
  const prevRolling = useRef(false);

  const setRot = (r: { x: number; y: number }) => {
    rotRef.current = r;
    setRotation(r);
  };

  useEffect(() => {
    if (isRolling && !prevRolling.current) {
      const cur = rotRef.current;
      setRot({ x: cur.x - 720 - Math.random() * 540, y: cur.y + 720 + Math.random() * 540 });
    }
    if (!isRolling && prevRolling.current && value && value > 0) {
      const face = VALUE_TO_FACE[value];
      const target = FACE_ROTATIONS[face];
      const cur = rotRef.current;
      setRot({
        x: Math.round(cur.x / 360) * 360 + target.x,
        y: Math.round(cur.y / 360) * 360 + target.y,
      });
    }
    prevRolling.current = isRolling;
  }, [isRolling, value]);

  const handleClick = () => { if (canRoll && !isRolling) onRoll(); };

  return (
    <div
      onClick={handleClick}
      className="dice-scene"
      style={{
        '--dice-size': `${size}px`,
        '--dice-border-color': colorHex,
        width: size,
        height: size,
        cursor: canRoll && !isRolling ? 'pointer' : 'default',
        filter: !canRoll && !isRolling ? 'brightness(0.6)' : 'none',
        perspective: size * 4,
      } as React.CSSProperties}
      aria-label={canRoll ? 'Roll dice' : 'Waiting'}
    >
      {/* Glow ring */}
      {(canRoll || isRolling) && (
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '25%',
          boxShadow: `0 0 ${isRolling ? '16px' : '8px'} ${colorHex}${isRolling ? 'aa' : '55'}`,
          pointerEvents: 'none', zIndex: -1,
          transition: 'box-shadow 0.3s ease',
        }} />
      )}

      <div
        className="dice-cube"
        style={{
          transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          transition: isRolling
            ? 'transform 0.6s linear'
            : 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.18)',
        }}
      >
        {/* Front=1 Back=6 Right=2 Left=5 Top=3 Bottom=4 */}
        <div className="dice-face" style={{ transform: 'translateZ(calc(var(--dice-size) / 2))' }}>
          <DiceFace value={1} colorHex={colorHex} />
        </div>
        <div className="dice-face" style={{ transform: 'rotateY(180deg) translateZ(calc(var(--dice-size) / 2))' }}>
          <DiceFace value={6} colorHex={colorHex} />
        </div>
        <div className="dice-face" style={{ transform: 'rotateY(90deg) translateZ(calc(var(--dice-size) / 2))' }}>
          <DiceFace value={2} colorHex={colorHex} />
        </div>
        <div className="dice-face" style={{ transform: 'rotateY(-90deg) translateZ(calc(var(--dice-size) / 2))' }}>
          <DiceFace value={5} colorHex={colorHex} />
        </div>
        <div className="dice-face" style={{ transform: 'rotateX(90deg) translateZ(calc(var(--dice-size) / 2))' }}>
          <DiceFace value={3} colorHex={colorHex} />
        </div>
        <div className="dice-face" style={{ transform: 'rotateX(-90deg) translateZ(calc(var(--dice-size) / 2))' }}>
          <DiceFace value={4} colorHex={colorHex} />
        </div>
      </div>
    </div>
  );
};
