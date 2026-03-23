'use client';
import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { PROFILES, Profile } from '@/lib/types';
import { getDayWords, dayThemes, Word } from '@/lib/words';

function LearnContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const day = parseInt(searchParams.get('day') || '1');
  const words = getDayWords(day);
  const theme = dayThemes[day];

  const [profile, setProfile] = useState<Profile | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [learned, setLearned] = useState<Set<string>>(new Set());

  useEffect(() => {
    const saved = localStorage.getItem('spain-trip-profile');
    if (saved) {
      const found = PROFILES.find(p => p.id === saved);
      if (found) setProfile(found);
      else router.push('/');
    } else router.push('/');

    const learnedKey = `learned-${saved}-${day}`;
    const savedLearned = localStorage.getItem(learnedKey);
    if (savedLearned) {
      try {
        setLearned(new Set(JSON.parse(savedLearned)));
      } catch {
        /* ignore parse errors */
      }
    }
  }, [day, router]);

  const currentWord: Word | undefined = words[currentIndex];

  const goNext = useCallback(() => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setFlipped(false);
    }
  }, [currentIndex, words.length]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setFlipped(false);
    }
  }, [currentIndex]);

  const toggleLearned = useCallback((wordId: string) => {
    setLearned(prev => {
      const next = new Set(prev);
      if (next.has(wordId)) next.delete(wordId);
      else next.add(wordId);
      const saved = localStorage.getItem('spain-trip-profile');
      localStorage.setItem(`learned-${saved}-${day}`, JSON.stringify([...next]));
      return next;
    });
  }, [day]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') { e.preventDefault(); setFlipped(f => !f); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [goNext, goPrev]);

  if (!profile || !currentWord) return null;

  const isLearned = learned.has(currentWord.id);

  return (
    <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => router.push('/dashboard')} className="text-white/50 hover:text-white transition-colors">
          &larr; Back
        </button>
        <div className="text-center">
          <p className="text-sm text-white/50">Day {day}: {theme?.name} {theme?.emoji}</p>
        </div>
        <span className="text-sm text-white/50">{learned.size}/{words.length}</span>
      </div>

      {/* Progress */}
      <div className="bg-white/5 rounded-full h-2 mb-8 overflow-hidden">
        <div
          className="progress-fill h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
          style={{ width: `${(learned.size / words.length) * 100}%` }}
        />
      </div>

      {/* Card counter */}
      <p className="text-center text-white/30 text-sm mb-4">
        Card {currentIndex + 1} of {words.length}
      </p>

      {/* Flashcard */}
      <div className="flashcard flex-1 flex items-center justify-center mb-8" onClick={() => setFlipped(f => !f)}>
        <div className={`flashcard-inner w-full relative cursor-pointer ${flipped ? 'flipped' : ''}`} style={{ minHeight: '320px' }}>
          {/* Front */}
          <div className="flashcard-front absolute inset-0 glass-strong p-8 flex flex-col items-center justify-center">
            {isLearned && <span className="absolute top-4 right-4 text-green-400 text-xl">&#10003;</span>}
            <span className="text-xs text-white/30 uppercase tracking-wider mb-4">{currentWord.category}</span>
            <h2 className="text-4xl font-black gradient-text mb-2">{currentWord.spanish}</h2>
            <p className="text-white/30 text-sm">{currentWord.pronunciation}</p>
            <p className="text-white/20 text-xs mt-6">Tap to reveal</p>
            {currentWord.difficulty === 'intermediate' && (
              <span className="absolute top-4 left-4 px-2 py-0.5 rounded text-xs bg-orange-500/20 text-orange-400">advanced</span>
            )}
          </div>
          {/* Back */}
          <div className="flashcard-back absolute inset-0 glass-strong p-8 flex flex-col items-center justify-center">
            <h2 className="text-3xl font-bold text-white mb-2">{currentWord.english}</h2>
            <p className="text-white/50 text-lg mb-4">{currentWord.spanish}</p>
            <div className="glass p-4 w-full mt-2">
              <p className="text-white/60 text-sm italic">&ldquo;{currentWord.example}&rdquo;</p>
              <p className="text-white/30 text-xs mt-1">{currentWord.exampleTranslation}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={(e) => { e.stopPropagation(); goPrev(); }}
          disabled={currentIndex === 0}
          className="btn-secondary flex-1 text-center disabled:opacity-30"
        >
          &larr; Prev
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); toggleLearned(currentWord.id); }}
          className={`px-6 py-3 rounded-xl font-semibold transition-all ${
            isLearned
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : 'bg-white/5 text-white/50 border border-white/10 hover:bg-green-500/10 hover:text-green-400'
          }`}
        >
          {isLearned ? '\u2713' : '\u25CB'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); goNext(); }}
          disabled={currentIndex === words.length - 1}
          className="btn-primary flex-1 text-center disabled:opacity-30"
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-2xl gradient-text font-bold animate-pulse">Loading...</div></div>}>
      <LearnContent />
    </Suspense>
  );
}
