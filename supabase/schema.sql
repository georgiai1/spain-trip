-- ============================================
-- Spain Trip Spanish Learning App - Supabase Schema
-- ============================================

-- 1. PROFILES TABLE
-- Pre-seeded with 3 users (Valentino, Jorge, Arturo)
-- ============================================
CREATE TABLE profiles (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  real_name text NOT NULL,
  level text NOT NULL DEFAULT 'beginner',
  avatar_emoji text NOT NULL DEFAULT '🎓',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on profiles"
  ON profiles FOR ALL
  USING (true)
  WITH CHECK (true);

-- Seed the 3 players
INSERT INTO profiles (id, name, real_name, level, avatar_emoji) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Valentino', 'Vesko', 'intermediate', '🐺'),
  ('22222222-2222-2222-2222-222222222222', 'Jorge', 'Georgi', 'beginner', '🦁'),
  ('33333333-3333-3333-3333-333333333333', 'Arturo', 'Atanas', 'beginner', '🦅');


-- 2. WORD_PROGRESS TABLE
-- Tracks which words each user has learned
-- ============================================
CREATE TABLE word_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  word_id text NOT NULL,
  day integer NOT NULL CHECK (day BETWEEN 1 AND 7),
  learned boolean DEFAULT false,
  quiz_score integer DEFAULT 0,
  attempts integer DEFAULT 0,
  learned_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(profile_id, word_id)
);

ALTER TABLE word_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on word_progress"
  ON word_progress FOR ALL
  USING (true)
  WITH CHECK (true);


-- 3. BATTLE_SESSIONS TABLE
-- Real-time battle sessions between players
-- ============================================
CREATE TABLE battle_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenger_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  opponent_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'finished')),
  day integer NOT NULL CHECK (day BETWEEN 1 AND 7),
  challenger_score integer DEFAULT 0,
  opponent_score integer DEFAULT 0,
  current_word_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE battle_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on battle_sessions"
  ON battle_sessions FOR ALL
  USING (true)
  WITH CHECK (true);


-- 4. BATTLE_ANSWERS TABLE
-- Individual answers recorded during battles
-- ============================================
CREATE TABLE battle_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id uuid NOT NULL REFERENCES battle_sessions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  word_id text NOT NULL,
  correct boolean NOT NULL,
  answer_time_ms integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE battle_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on battle_answers"
  ON battle_answers FOR ALL
  USING (true)
  WITH CHECK (true);


-- 5. DAILY_SCORES TABLE
-- Aggregated daily scores for the scoreboard
-- ============================================
CREATE TABLE daily_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  day integer NOT NULL CHECK (day BETWEEN 1 AND 7),
  words_learned integer DEFAULT 0,
  quiz_score integer DEFAULT 0,
  battle_wins integer DEFAULT 0,
  total_score integer DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(profile_id, day)
);

ALTER TABLE daily_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on daily_scores"
  ON daily_scores FOR ALL
  USING (true)
  WITH CHECK (true);


-- 6. FUNCTION: update_daily_score
-- Upserts daily_scores when word_progress changes
-- ============================================
CREATE OR REPLACE FUNCTION update_daily_score()
RETURNS TRIGGER AS $$
DECLARE
  v_words_learned integer;
  v_quiz_score integer;
BEGIN
  -- Count learned words for this user on this day
  SELECT
    COUNT(*) FILTER (WHERE learned = true),
    COALESCE(SUM(quiz_score), 0)
  INTO v_words_learned, v_quiz_score
  FROM word_progress
  WHERE profile_id = NEW.profile_id AND day = NEW.day;

  -- Upsert the daily score
  INSERT INTO daily_scores (profile_id, day, words_learned, quiz_score, total_score, updated_at)
  VALUES (
    NEW.profile_id,
    NEW.day,
    v_words_learned,
    v_quiz_score,
    (v_words_learned * 10) + v_quiz_score,
    now()
  )
  ON CONFLICT (profile_id, day)
  DO UPDATE SET
    words_learned = EXCLUDED.words_learned,
    quiz_score = EXCLUDED.quiz_score,
    total_score = EXCLUDED.total_score,
    updated_at = now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: auto-update daily_scores on word_progress changes
CREATE TRIGGER on_word_progress_change
  AFTER INSERT OR UPDATE ON word_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_score();


-- 7. ENABLE REALTIME
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE battle_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE daily_scores;
ALTER PUBLICATION supabase_realtime ADD TABLE word_progress;
