export interface Profile {
  id: string;
  name: string;
  real_name: string;
  level: 'beginner' | 'intermediate';
  avatar_emoji: string;
}

export interface WordProgress {
  id: string;
  profile_id: string;
  word_id: string;
  day: number;
  learned: boolean;
  quiz_score: number;
  attempts: number;
  learned_at: string | null;
}

export interface DailyScore {
  id: string;
  profile_id: string;
  day: number;
  words_learned: number;
  quiz_score: number;
  battle_wins: number;
  total_score: number;
  profiles?: Profile;
}

export interface BattleSession {
  id: string;
  challenger_id: string;
  opponent_id: string | null;
  status: 'waiting' | 'active' | 'finished';
  day: number;
  challenger_score: number;
  opponent_score: number;
  current_word_index: number;
}

export type QuizQuestion = {
  word: import('./words').Word;
  options: string[];
  correctIndex: number;
  type: 'es-to-en' | 'en-to-es' | 'fill-blank';
};

// The 3 hardcoded profiles
export const PROFILES: Profile[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Valentino',
    real_name: 'Vesko',
    level: 'intermediate',
    avatar_emoji: '🔥',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Jorge',
    real_name: 'Georgi',
    level: 'beginner',
    avatar_emoji: '⚡',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'Arturo',
    real_name: 'Atanas',
    level: 'beginner',
    avatar_emoji: '🎯',
  },
];

export function getCurrentDay(): number {
  // Trip starts on a configurable date, default to today
  const tripStart = new Date('2026-03-23'); // Trip start date
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - tripStart.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(7, diffDays + 1));
}
