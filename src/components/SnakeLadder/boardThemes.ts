// Board theme definitions for Snake & Ladder

export interface BoardTheme {
  id: string;
  name: string;
  icon: string;
  cellDark: string;
  cellLight: string;
  cellDarkText: string;
  cellLightText: string;
  snakeStroke: string;
  snakeGlow: string;
  ladderStroke: string;
  ladderRung: string;
  ladderGlow: string;
  boardBg: string;
  boardBorder: string;
  tokenBorder: string;
  accentGlow: string;
  svgGlowColor: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'classic',
    name: 'Classic',
    icon: '🎲',
    cellLight: '#FFFDF0', // Warm cream cell
    cellDark: '#AADAFA',  // Soft blue cell
    cellDarkText: '#1E293B',
    cellLightText: '#1E293B',
    snakeStroke: '#EF4444',
    snakeGlow: 'rgba(239,68,68,0.3)',
    ladderStroke: '#5C3D2E', // Classic wooden ladder frame
    ladderRung: '#D97706',   // Wood rungs
    ladderGlow: 'rgba(92,61,46,0.3)',
    boardBg: '#FFFFFF',
    boardBorder: '#2563EB',  // Thick blue border
    tokenBorder: '#FFFFFF',
    accentGlow: 'rgba(37,99,235,0.15)',
    svgGlowColor: '#2563EB',
  },
  {
    id: 'jungle',
    name: 'Jungle',
    icon: '🌿',
    cellLight: '#F3FBF4', // Off-white jungle cell
    cellDark: '#A2DFB0',  // Lush soft green cell
    cellDarkText: '#166534',
    cellLightText: '#166534',
    snakeStroke: '#22C55E', // Jungle green snake
    snakeGlow: 'rgba(34,197,94,0.3)',
    ladderStroke: '#78350F', // Dark bamboo ladder
    ladderRung: '#B45309',   // Light bamboo rungs
    ladderGlow: 'rgba(120,53,15,0.3)',
    boardBg: '#F0FDF4',
    boardBorder: '#16A34A',
    tokenBorder: '#FFFFFF',
    accentGlow: 'rgba(22,163,74,0.15)',
    svgGlowColor: '#16A34A',
  },
  {
    id: 'space',
    name: 'Space',
    icon: '🚀',
    cellLight: '#1E293B', // Cosmic purple/slate cell
    cellDark: '#0B0F19',  // Void cell
    cellDarkText: '#A78BFA',
    cellLightText: '#60A5FA',
    snakeStroke: '#A78BFA', // Purple nebula snake
    snakeGlow: 'rgba(167,139,250,0.4)',
    ladderStroke: '#3B82F6', // Force field rails
    ladderRung: '#60A5FA',   // Plasma rungs
    ladderGlow: 'rgba(59,130,246,0.4)',
    boardBg: '#030712',
    boardBorder: '#4F46E5',
    tokenBorder: '#FFFFFF',
    accentGlow: 'rgba(79,70,229,0.2)',
    svgGlowColor: '#4F46E5',
  },
  {
    id: 'neon',
    name: 'Neon',
    icon: '⚡',
    cellLight: '#180B24', // Synthwave deep purple
    cellDark: '#0D0D15',  // Dark neon cell
    cellDarkText: '#EC4899', // Hot pink text
    cellLightText: '#06B6D4', // Cyan text
    snakeStroke: '#EC4899', // Hot pink snake
    snakeGlow: 'rgba(236,72,153,0.6)',
    ladderStroke: '#06B6D4', // Electric cyan rails
    ladderRung: '#22D3EE',   // Glowing cyan rungs
    ladderGlow: 'rgba(6,182,212,0.6)',
    boardBg: '#09090E',
    boardBorder: '#DB2777',
    tokenBorder: '#FFFFFF',
    accentGlow: 'rgba(219,39,119,0.25)',
    svgGlowColor: '#EC4899',
  },
];

export const DEFAULT_THEME = BOARD_THEMES[0];
