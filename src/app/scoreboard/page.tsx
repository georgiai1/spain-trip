'use client';
import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { PROFILES, Profile, getCurrentDay } from '@/lib/types';
import { dayThemes, WORDS_PER_DAY } from '@/lib/words';

interface PlayerScore {
  profile: Profile;
  wordsLearned: number;
  quizBest: number;
  totalScore: number;
}

function ScoreboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const day = parseInt(searchParams.get('day') || String(getCurrentDay()));
  const theme = dayThemes[day];

  const [scores, setScores] = useState<PlayerScore[]>([]);

  useEffect(() => {
    const playerScores: PlayerScore[] = PROFILES.map(profile => {
      const learnedKey = `learned-${profile.id}-${day}`;
      const savedLearned = localStorage.getItem(learnedKey);
      let wordsLearned = 0;
      if (savedLearned) {
        try {
          wordsLearned = JSON.parse(savedLearned).length;
        } catch {
          wordsLearned = 0;
        }
      }

      const quizKey = `quiz-best-${profile.id}-${day}`;
      const quizBest = parseInt(localStorage.getItem(quizKey) || '0');

      return {
        profile,
        wordsLearned,
        quizBest,
        totalScore: (wordsLearned * 10) + quizBest,
      };
    });

    playerScores.sort((a, b) => b.totalScore - a.totalScore);
    setScores(playerScores);
  }, [day]);

  const medals = ['\u{1F947}', '\u{1F948}', '\u{1F949}'];
  const maxScore = Math.max(...scores.map(s => s.totalScore), 1);

  return (
    <div className="min-h-screen p-6 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-8">
        <button onClick={() => router.push('/dashboard')} className="text-white/50 hover:text-white">&larr; Back</button>
        <h1 className="text-xl font-bold gradient-text">Scoreboard</h1>
        <span className="text-sm text-white/50">Day {day}</span>
      </div>

      <div className="glass p-4 mb-6 text-center">
        <p className="text-white/50 text-sm">Day {day}: {theme?.name} {theme?.emoji}</p>
      </div>

      {/* Podium */}
      <div className="space-y-4">
        {scores.map((s, i) => (
          <div key={s.profile.id} className={`glass p-6 slide-up ${i === 0 && s.totalScore > 0 ? 'border-yellow-500/30 shadow-lg shadow-yellow-500/10' : ''}`}
            style={{ animationDelay: `${i * 0.1}s`, animationFillMode: 'both' }}>
            <div className="flex items-center gap-4 mb-3">
              <span className="text-2xl">{medals[i]}</span>
              <span className="text-3xl">{s.profile.avatar_emoji}</span>
              <div className="flex-1">
                <h3 className="font-bold text-lg">{s.profile.name}</h3>
                <p className="text-white/40 text-xs">{s.profile.level}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black gradient-text">{s.totalScore}</p>
                <p className="text-white/30 text-xs">points</p>
              </div>
            </div>

            {/* Score bar */}
            <div className="bg-white/5 rounded-full h-3 overflow-hidden mb-3">
              <div className="progress-fill h-full rounded-full"
                style={{
                  width: `${(s.totalScore / maxScore) * 100}%`,
                  background: i === 0 ? 'linear-gradient(90deg, #ffd166, #ff6b35)' : i === 1 ? 'linear-gradient(90deg, #a0a0b0, #707080)' : 'linear-gradient(90deg, #cd7f32, #8b5e34)'
                }} />
            </div>

            <div className="flex justify-between text-sm text-white/40">
              <span>{'\u{1F4DA}'} {s.wordsLearned}/{WORDS_PER_DAY} words</span>
              <span>{'\u{1F9E0}'} {s.quizBest} quiz pts</span>
            </div>
          </div>
        ))}
      </div>

      {scores.length > 0 && scores[0].totalScore === 0 && (
        <div className="text-center mt-8 text-white/30">
          <p>No scores yet today!</p>
          <p className="text-sm mt-1">Start learning to climb the board</p>
        </div>
      )}
    </div>
  );
}

export default function ScoreboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-2xl gradient-text font-bold animate-pulse">Loading...</div></div>}>
      <ScoreboardContent />
    </Suspense>
  );
}
