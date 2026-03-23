import { createClient, RealtimeChannel } from "@supabase/supabase-js";

// ============================================
// Database Types
// ============================================

export type Profile = {
  id: string;
  name: string;
  real_name: string;
  level: "beginner" | "intermediate";
  avatar_emoji: string;
  created_at: string;
};

export type WordProgress = {
  id: string;
  profile_id: string;
  word_id: string;
  day: number;
  learned: boolean;
  quiz_score: number;
  attempts: number;
  learned_at: string | null;
  created_at: string;
};

export type BattleSession = {
  id: string;
  challenger_id: string;
  opponent_id: string | null;
  status: "waiting" | "active" | "finished";
  day: number;
  challenger_score: number;
  opponent_score: number;
  current_word_index: number;
  created_at: string;
};

export type BattleAnswer = {
  id: string;
  battle_id: string;
  profile_id: string;
  word_id: string;
  correct: boolean;
  answer_time_ms: number;
  created_at: string;
};

export type DailyScore = {
  id: string;
  profile_id: string;
  day: number;
  words_learned: number;
  quiz_score: number;
  battle_wins: number;
  total_score: number;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at"> & { created_at?: string };
        Update: Partial<Omit<Profile, "id">>;
      };
      word_progress: {
        Row: WordProgress;
        Insert: Omit<WordProgress, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<WordProgress, "id">>;
      };
      battle_sessions: {
        Row: BattleSession;
        Insert: Omit<BattleSession, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<BattleSession, "id">>;
      };
      battle_answers: {
        Row: BattleAnswer;
        Insert: Omit<BattleAnswer, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<BattleAnswer, "id">>;
      };
      daily_scores: {
        Row: DailyScore;
        Insert: Omit<DailyScore, "id" | "updated_at"> & {
          id?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<DailyScore, "id">>;
      };
    };
  };
};

// ============================================
// Supabase Client
// ============================================

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ============================================
// Profile IDs (fixed UUIDs)
// ============================================

export const PROFILE_IDS = {
  VALENTINO: "11111111-1111-1111-1111-111111111111",
  JORGE: "22222222-2222-2222-2222-222222222222",
  ARTURO: "33333333-3333-3333-3333-333333333333",
} as const;

// ============================================
// Helper Functions
// ============================================

/** Fetch all profiles */
export async function getProfiles() {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("name");

  if (error) throw error;
  return data as Profile[];
}

/** Fetch word progress for a user on a specific day */
export async function getWordProgress(profileId: string, day: number) {
  const { data, error } = await supabase
    .from("word_progress")
    .select("*")
    .eq("profile_id", profileId)
    .eq("day", day);

  if (error) throw error;
  return data as WordProgress[];
}

/** Mark a word as learned (upsert) */
export async function markWordLearned(
  profileId: string,
  wordId: string,
  day: number
) {
  const { data, error } = await supabase
    .from("word_progress")
    .upsert(
      {
        profile_id: profileId,
        word_id: wordId,
        day,
        learned: true,
        learned_at: new Date().toISOString(),
      },
      { onConflict: "profile_id,word_id" }
    )
    .select()
    .single();

  if (error) throw error;
  return data as WordProgress;
}

/** Update quiz score for a word (upsert) */
export async function updateQuizScore(
  profileId: string,
  wordId: string,
  day: number,
  score: number,
  attempts: number
) {
  const { data, error } = await supabase
    .from("word_progress")
    .upsert(
      {
        profile_id: profileId,
        word_id: wordId,
        day,
        quiz_score: score,
        attempts,
      },
      { onConflict: "profile_id,word_id" }
    )
    .select()
    .single();

  if (error) throw error;
  return data as WordProgress;
}

/** Fetch daily scores for a specific day (scoreboard) */
export async function getDailyScores(day: number) {
  const { data, error } = await supabase
    .from("daily_scores")
    .select("*, profiles(*)")
    .eq("day", day)
    .order("total_score", { ascending: false });

  if (error) throw error;
  return data as (DailyScore & { profiles: Profile })[];
}

/** Upsert a daily score entry */
export async function updateDailyScore(
  profileId: string,
  day: number,
  wordsLearned: number,
  quizScore: number
) {
  const totalScore = wordsLearned * 10 + quizScore;

  const { data, error } = await supabase
    .from("daily_scores")
    .upsert(
      {
        profile_id: profileId,
        day,
        words_learned: wordsLearned,
        quiz_score: quizScore,
        total_score: totalScore,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "profile_id,day" }
    )
    .select()
    .single();

  if (error) throw error;
  return data as DailyScore;
}

// ============================================
// Realtime Subscriptions
// ============================================

/** Subscribe to daily_scores changes for a specific day */
export function subscribeToDailyScores(
  day: number,
  callback: (scores: DailyScore) => void
): RealtimeChannel {
  return supabase
    .channel(`daily_scores_day_${day}`)
    .on<DailyScore>(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "daily_scores",
        filter: `day=eq.${day}`,
      },
      (payload) => {
        callback(payload.new as DailyScore);
      }
    )
    .subscribe();
}

/** Subscribe to battle_sessions changes */
export function subscribeToBattles(
  callback: (battle: BattleSession) => void
): RealtimeChannel {
  return supabase
    .channel("battle_sessions")
    .on<BattleSession>(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "battle_sessions",
      },
      (payload) => {
        callback(payload.new as BattleSession);
      }
    )
    .subscribe();
}

// ============================================
// Battle Functions
// ============================================

/** Create a new battle session (status: 'waiting') */
export async function createBattle(challengerId: string, day: number) {
  const { data, error } = await supabase
    .from("battle_sessions")
    .insert({
      challenger_id: challengerId,
      opponent_id: null,
      status: "waiting",
      day,
      challenger_score: 0,
      opponent_score: 0,
      current_word_index: 0,
    })
    .select()
    .single();

  if (error) throw error;
  return data as BattleSession;
}

/** Join an existing battle session */
export async function joinBattle(battleId: string, opponentId: string) {
  const { data, error } = await supabase
    .from("battle_sessions")
    .update({
      opponent_id: opponentId,
      status: "active",
    })
    .eq("id", battleId)
    .select()
    .single();

  if (error) throw error;
  return data as BattleSession;
}

/** Record an answer in a battle */
export async function submitBattleAnswer(
  battleId: string,
  profileId: string,
  wordId: string,
  correct: boolean,
  timeMs: number
) {
  const { data, error } = await supabase
    .from("battle_answers")
    .insert({
      battle_id: battleId,
      profile_id: profileId,
      word_id: wordId,
      correct,
      answer_time_ms: timeMs,
    })
    .select()
    .single();

  if (error) throw error;
  return data as BattleAnswer;
}

/** Update battle scores */
export async function updateBattleScore(
  battleId: string,
  challengerScore: number,
  opponentScore: number
) {
  const { data, error } = await supabase
    .from("battle_sessions")
    .update({
      challenger_score: challengerScore,
      opponent_score: opponentScore,
    })
    .eq("id", battleId)
    .select()
    .single();

  if (error) throw error;
  return data as BattleSession;
}
