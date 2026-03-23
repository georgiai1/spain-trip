'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Profile, PROFILES, getCurrentDay } from '@/lib/types';
import { dayThemes, TOTAL_DAYS, WORDS_PER_DAY } from '@/lib/words';

const MODES = [
  { key: 'learn', label: 'Learn', emoji: '\u{1F4DA}', desc: 'Flashcards', color: 'from-blue-500 to-cyan-500', path: '/learn' },
  { key: 'quiz', label: 'Quiz', emoji: '\u{1F9E0}', desc: 'Test yourself', color: 'from-purple-500 to-pink-500', path: '/quiz' },
  { key: 'battle', label: 'Battle', emoji: '\u2694\uFE0F', desc: 'Challenge amigos', color: 'from-red-500 to-orange-500', path: '/battle' },
  { key: 'scoreboard', label: 'Scoreboard', emoji: '\u{1F3C6}', desc: 'Rankings', color: 'from-yellow-500 to-amber-500', path: '/scoreboard' },
];

export default function Dashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selectedDay, setSelectedDay] = useState(getCurrentDay());
  const [loaded, setLoaded] = useState(false);
  const [learnedCount, setLearnedCount] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem('spain-trip-profile');
    if (saved) {
      const found = PROFILES.find(p => p.id === saved);
      if (found) setProfile(found);
      else router.push('/');
    } else {
      router.push('/');
    }
    setLoaded(true);
  }, [router]);

  useEffect(() => {
    if (!profile) return;
    const learnedKey = `learned-${profile.id}-${selectedDay}`;
    const savedLearned = localStorage.getItem(learnedKey);
    if (savedLearned) {
      try {
        setLearnedCount(JSON.parse(savedLearned).length);
      } catch {
        setLearnedCount(0);
      }
    } else {
      setLearnedCount(0);
    }
  }, [profile, selectedDay]);

  if (!loaded || !profile) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-2xl gradient-text font-bold animate-pulse">Loading...</div>
    </div>
  );

  const theme = dayThemes[selectedDay];

  return (
    <div className="min-h-screen p-6 max-w-2xl mx-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-8 slide-up">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{profile.avatar_emoji}</span>
          <div>
            <h2 className="font-bold text-lg">{profile.name}</h2>
            <p className="text-white/40 text-xs">{profile.level}</p>
          </div>
        </div>
        <button
          onClick={() => { localStorage.removeItem('spain-trip-profile'); router.push('/'); }}
          className="text-white/40 text-sm hover:text-white/70 transition-colors"
        >
          Switch profile
        </button>
      </div>

      {/* Day selector */}
      <div className="mb-8 slide-up" style={{ animationDelay: '0.1s', animationFillMode: 'both' }}>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1).map(day => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`flex-shrink-0 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                day === selectedDay
                  ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/25'
                  : day <= getCurrentDay()
                    ? 'glass text-white/70 hover:text-white'
                    : 'glass text-white/30 opacity-50'
              }`}
            >
              <div className="text-xs opacity-70">Day {day}</div>
              <div>{dayThemes[day]?.emoji}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Current day theme */}
      <div className="glass p-6 mb-8 slide-up" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">{theme?.emoji}</span>
          <div>
            <h3 className="text-xl font-bold">Day {selectedDay}: {theme?.name}</h3>
            <p className="text-white/50 text-sm">{theme?.description}</p>
          </div>
        </div>
        <div className="mt-4 bg-white/5 rounded-full h-2 overflow-hidden">
          <div
            className="progress-fill h-full bg-gradient-to-r from-orange-500 to-yellow-500 rounded-full"
            style={{ width: `${(learnedCount / WORDS_PER_DAY) * 100}%` }}
          />
        </div>
        <p className="text-white/30 text-xs mt-2">{learnedCount} / {WORDS_PER_DAY} words learned today</p>
      </div>

      {/* Mode cards */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {MODES.map((mode, i) => (
          <button
            key={mode.key}
            onClick={() => router.push(`${mode.path}?day=${selectedDay}`)}
            className="glass card-hover p-6 text-left slide-up"
            style={{ animationDelay: `${0.3 + i * 0.1}s`, animationFillMode: 'both' }}
          >
            <span className="text-3xl mb-3 block">{mode.emoji}</span>
            <h3 className="font-bold text-lg">{mode.label}</h3>
            <p className="text-white/40 text-sm">{mode.desc}</p>
          </button>
        ))}
      </div>

      {/* Footer */}
      <div className="text-center text-white/20 text-sm slide-up" style={{ animationDelay: '0.7s', animationFillMode: 'both' }}>
        <p>Vamos! - Your Spanish adventure awaits</p>
      </div>
    </div>
  );
}
