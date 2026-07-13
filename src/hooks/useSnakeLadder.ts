import { useState, useRef, useCallback } from 'react';

export type SLDifficulty = 'easy' | 'medium' | 'hard';
export type SLGamePhase = 'lobby' | 'playing' | 'over';

export interface SLPlayer {
  id: number;
  name: string;
  colorHex: string;
  position: number;
  isBot: boolean;
  difficulty: SLDifficulty;
  finished: boolean;
  rank: number;
}

export interface SLEvent {
  type: 'snake' | 'ladder' | 'win' | 'normal';
  message: string;
}

export const SNAKES: Record<number, number> = {
  17: 7, 54: 34, 62: 19, 64: 60,
  87: 24, 93: 73, 95: 75, 99: 78,
};

export const LADDERS: Record<number, number> = {
  4: 14, 9: 31, 20: 38, 28: 84,
  40: 59, 51: 67, 63: 81, 71: 91,
};

export const PLAYER_COLOR_OPTIONS = [
  { hex: '#a855f7', label: 'Purple' },
  { hex: '#22c55e', label: 'Green' },
  { hex: '#f59e0b', label: 'Amber' },
  { hex: '#ef4444', label: 'Red' },
];

function botRoll(
  difficulty: SLDifficulty,
  botPos: number,
  leaderPos: number,
  consecutiveSnakes: number,
): number {
  const base = () => Math.ceil(Math.random() * 6);

  if (difficulty === 'easy') return base();

  const behind = leaderPos - botPos;
  const isStruggling = consecutiveSnakes >= 2;
  const neededToWin = 100 - botPos;

  if (difficulty === 'hard' && neededToWin <= 6 && neededToWin >= 1) {
    if (Math.random() < 0.4) return neededToWin;
  }

  const biasThreshold = difficulty === 'hard' ? 15 : 20;
  const biasChance = difficulty === 'hard' ? 0.35 : 0.18;

  if (behind > biasThreshold && Math.random() < biasChance) {
    return Math.ceil(Math.random() * 3) + 3;
  }

  if (isStruggling && difficulty === 'hard' && Math.random() < 0.3) {
    return Math.ceil(Math.random() * 4) + 2;
  }

  return base();
}

export const useSnakeLadder = (
  onDiceRolled?: (playerId: number, value: number) => Promise<void>
) => {
  const [gamePhase, setGamePhase] = useState<SLGamePhase>('lobby');
  const [players, setPlayers] = useState<SLPlayer[]>([]);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [lastEvent, setLastEvent] = useState<SLEvent | null>(null);

  const playersRef = useRef<SLPlayer[]>([]);
  const currentTurnRef = useRef(0);
  const gamePhaseRef = useRef<SLGamePhase>('lobby');
  const isRollingRef = useRef(false);
  const finishedCountRef = useRef(0);
  const consecutiveSnakesRef = useRef<Record<number, number>>({});
  const onEventRef = useRef<((ev: SLEvent) => void) | null>(null);
  const onDiceRolledRef = useRef(onDiceRolled);
  onDiceRolledRef.current = onDiceRolled;

  const syncPlayers = (p: SLPlayer[]) => { playersRef.current = p; setPlayers(p); };
  const syncTurn = (t: number) => { currentTurnRef.current = t; setCurrentTurn(t); };
  const syncPhase = (ph: SLGamePhase) => { gamePhaseRef.current = ph; setGamePhase(ph); };

  const getNextActiveTurn = (after: number, ps: SLPlayer[]) => {
    let next = (after + 1) % ps.length;
    for (let i = 0; i < ps.length; i++) {
      if (!ps[next].finished) return next;
      next = (next + 1) % ps.length;
    }
    return next;
  };

  const resolveTurn = useCallback((final: number) => {
    if (gamePhaseRef.current !== 'playing') { isRollingRef.current = false; return; }

    const curPs = [...playersRef.current];
    const idx = currentTurnRef.current;
    const curPlayer = { ...curPs[idx] };
    let newPos = curPlayer.position + final;

    if (newPos > 100) newPos = 100 - (newPos - 100);

    let ev: SLEvent = { type: 'normal', message: `${curPlayer.name} moved to ${newPos}` };

    if (SNAKES[newPos] !== undefined) {
      const tail = SNAKES[newPos];
      ev = { type: 'snake', message: `🐍 ${curPlayer.name} slid from ${newPos} → ${tail}!` };
      newPos = tail;
      consecutiveSnakesRef.current[curPlayer.id] = (consecutiveSnakesRef.current[curPlayer.id] ?? 0) + 1;
    } else if (LADDERS[newPos] !== undefined) {
      const top = LADDERS[newPos];
      ev = { type: 'ladder', message: `🪜 ${curPlayer.name} climbed from ${newPos} → ${top}!` };
      newPos = top;
      consecutiveSnakesRef.current[curPlayer.id] = 0;
    } else {
      consecutiveSnakesRef.current[curPlayer.id] = 0;
    }

    curPlayer.position = newPos;

    if (newPos === 100) {
      finishedCountRef.current += 1;
      curPlayer.finished = true;
      curPlayer.rank = finishedCountRef.current;
      ev = { type: 'win', message: `🏆 ${curPlayer.name} finished #${curPlayer.rank}!` };
    }

    setLastEvent(ev);
    if (onEventRef.current) onEventRef.current(ev);
    curPs[idx] = curPlayer;
    syncPlayers(curPs);

    const unfinished = curPs.filter(p => !p.finished);
    if (unfinished.length <= 1) {
      if (unfinished.length === 1) {
        const lastIdx = curPs.findIndex(p => p.id === unfinished[0].id);
        finishedCountRef.current += 1;
        const updated = [...curPs];
        updated[lastIdx] = { ...updated[lastIdx], finished: true, rank: finishedCountRef.current };
        syncPlayers(updated);
      }
      setTimeout(() => syncPhase('over'), 1200);
      isRollingRef.current = false;
      return;
    }

    const nextTurn = getNextActiveTurn(idx, curPs);
    syncTurn(nextTurn);
    isRollingRef.current = false;

    if (curPs[nextTurn].isBot) {
      const baseDelay = curPs[nextTurn].difficulty === 'easy' ? 600
        : curPs[nextTurn].difficulty === 'hard' ? 1300 : 950;
      const delay = baseDelay + Math.random() * 400;
      setTimeout(() => {
        if (gamePhaseRef.current === 'playing') triggerRoll();
      }, delay);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const triggerRoll = useCallback(() => {
    if (isRollingRef.current || gamePhaseRef.current !== 'playing') return;
    isRollingRef.current = true;
    setIsRolling(true);

    const ps = playersRef.current;
    const idx = currentTurnRef.current;
    const player = ps[idx];

    const leaderPos = Math.max(...ps.filter(p => !p.finished).map(p => p.position));
    const conSnakes = consecutiveSnakesRef.current[player.id] ?? 0;

    let ticks = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.ceil(Math.random() * 6));
      ticks++;
      if (ticks >= 9) {
        clearInterval(interval);

        const final = player.isBot
          ? botRoll(player.difficulty, player.position, leaderPos, conSnakes)
          : Math.ceil(Math.random() * 6);

        setDiceValue(final);
        setIsRolling(false);

        setTimeout(() => {
          if (onDiceRolledRef.current) {
            onDiceRolledRef.current(player.id, final).then(() => {
              resolveTurn(final);
            });
          } else {
            resolveTurn(final);
          }
        }, 350);
      }
    }, 70);
  }, [resolveTurn]);

  const rollDice = useCallback(() => {
    const player = playersRef.current[currentTurnRef.current];
    if (!player || player.isBot || player.finished) return;
    triggerRoll();
  }, [triggerRoll]);

  const startGame = useCallback((
    configPlayers: Omit<SLPlayer, 'position' | 'finished' | 'rank'>[],
    onEvent?: (ev: SLEvent) => void,
  ) => {
    finishedCountRef.current = 0;
    isRollingRef.current = false;
    consecutiveSnakesRef.current = {};
    if (onEvent) onEventRef.current = onEvent;
    const ps: SLPlayer[] = configPlayers.map(p => ({ ...p, position: 0, finished: false, rank: 0 }));
    playersRef.current = ps;
    currentTurnRef.current = 0;
    setPlayers(ps);
    setCurrentTurn(0);
    setDiceValue(null);
    setLastEvent(null);
    syncPhase('playing');
    if (ps[0].isBot) {
      const d = ps[0].difficulty === 'easy' ? 700 : 1200;
      setTimeout(() => triggerRoll(), d);
    }
  }, [triggerRoll]);

  const resetToLobby = useCallback(() => {
    isRollingRef.current = false;
    syncPhase('lobby');
    setPlayers([]);
    setDiceValue(null);
    setLastEvent(null);
    finishedCountRef.current = 0;
    consecutiveSnakesRef.current = {};
    onEventRef.current = null;
  }, []);

  return {
    gamePhase, players, currentTurn, diceValue, isRolling, lastEvent,
    startGame, rollDice, resetToLobby,
  };
};
