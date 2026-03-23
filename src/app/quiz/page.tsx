'use client';
import { Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { PROFILES, Profile } from '@/lib/types';
import { getDayWords, dayThemes } from '@/lib/words';
import { generateQuiz, calculateScore, QuizQuestion } from '@/lib/quiz';

function QuizContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const day = parseInt(searchParams.get('day') || '1');
  const words = getDayWords(day);
  const theme = dayThemes[day];

  const [profile, setProfile] = useState<Profile | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState(10);
  const [gameState, setGameState] = useState<'ready' | 'playing' | 'finished'>('ready');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const finalScoreRef = useRef(0);
  const finalCorrectRef = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem('spain-trip-profile');
    if (saved) {
      const found = PROFILES.find(p => p.id === saved);
      if (found) setProfile(found);
      else router.push('/');
    } else router.push('/');
  }, [router]);

  const startQuiz = useCallback(() => {
    const q = generateQuiz(words, 10);
    setQuestions(q);
    setCurrentQ(0);
    setScore(0);
    setCorrectCount(0);
    setGameState('playing');
    setTimeLeft(10);
    setSelectedAnswer(null);
    setIsCorrect(null);
    startTimeRef.current = Date.now();
    finalScoreRef.current = 0;
    finalCorrectRef.current = 0;
  }, [words]);

  useEffect(() => {
    if (gameState !== 'playing' || selectedAnswer !== null) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setSelectedAnswer(-1);
          setIsCorrect(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState, currentQ, selectedAnswer]);

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return;
    if (timerRef.current) clearInterval(timerRef.current);

    const correct = index === questions[currentQ].correctIndex;
    const timeMs = Date.now() - startTimeRef.current;
    const points = calculateScore(correct, timeMs);

    setSelectedAnswer(index);
    setIsCorrect(correct);
    if (correct) {
      setScore(prev => prev + points);
      setCorrectCount(prev => prev + 1);
      finalScoreRef.current += points;
      finalCorrectRef.current += 1;
    }

    setTimeout(() => {
      if (currentQ + 1 >= questions.length) {
        const totalScore = finalScoreRef.current;
        const totalCorrect = finalCorrectRef.current;
        setGameState('finished');
        // Save best score
        const saved = localStorage.getItem('spain-trip-profile');
        const key = `quiz-best-${saved}-${day}`;
        const prev = parseInt(localStorage.getItem(key) || '0');
        if (totalScore > prev) localStorage.setItem(key, totalScore.toString());
        // Store for results display
        finalScoreRef.current = totalScore;
        finalCorrectRef.current = totalCorrect;
      } else {
        setCurrentQ(prev => prev + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
        setTimeLeft(10);
        startTimeRef.current = Date.now();
      }
    }, 1200);
  };

  if (!profile) return null;

  // Ready screen
  if (gameState === 'ready') {
    return (
      <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col items-center justify-center relative">
        <button onClick={() => router.push('/dashboard')} className="absolute top-6 left-6 text-white/50 hover:text-white">&larr; Back</button>
        <span className="text-6xl mb-6">{'\u{1F9E0}'}</span>
        <h1 className="text-3xl font-black gradient-text mb-2">Quiz Time!</h1>
        <p className="text-white/50 mb-2">Day {day}: {theme?.name}</p>
        <p className="text-white/30 text-sm mb-8">10 questions, 10 seconds each</p>
        <button onClick={startQuiz} className="btn-primary text-lg px-8 py-4">Start Quiz</button>
      </div>
    );
  }

  // Finished screen
  if (gameState === 'finished') {
    const pct = Math.round((finalCorrectRef.current / questions.length) * 100);
    return (
      <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col items-center justify-center">
        <span className="text-6xl mb-6 score-pop">{pct >= 80 ? '\u{1F389}' : pct >= 50 ? '\u{1F44D}' : '\u{1F4AA}'}</span>
        <h1 className="text-3xl font-black gradient-text mb-4 score-pop">
          {pct >= 80 ? 'Increible!' : pct >= 50 ? 'Bien hecho!' : 'Keep practicing!'}
        </h1>
        <div className="glass p-6 w-full mb-6 text-center">
          <p className="text-4xl font-black text-white mb-2">{finalScoreRef.current}</p>
          <p className="text-white/50">points</p>
          <div className="flex justify-center gap-8 mt-4">
            <div>
              <p className="text-2xl font-bold text-green-400">{finalCorrectRef.current}</p>
              <p className="text-white/30 text-sm">correct</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-red-400">{questions.length - finalCorrectRef.current}</p>
              <p className="text-white/30 text-sm">wrong</p>
            </div>
          </div>
        </div>
        <div className="flex gap-4">
          <button onClick={startQuiz} className="btn-primary">Try Again</button>
          <button onClick={() => router.push('/dashboard')} className="btn-secondary">Dashboard</button>
        </div>
      </div>
    );
  }

  // Playing
  const q = questions[currentQ];
  if (!q) return null;

  return (
    <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <span className="text-white/50 text-sm">Q{currentQ + 1}/{questions.length}</span>
        <span className="text-2xl font-bold gradient-text">{score}</span>
        <span className={`text-lg font-bold ${timeLeft <= 3 ? 'text-red-400 animate-pulse' : 'text-white/70'}`}>
          {timeLeft}s
        </span>
      </div>

      {/* Timer bar */}
      <div className="bg-white/5 rounded-full h-1.5 mb-8 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-green-500 to-red-500 rounded-full transition-all duration-1000"
          style={{ width: `${(timeLeft / 10) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <p className="text-white/40 text-sm mb-2">
          {q.type === 'es-to-en' ? 'What does this mean?' : 'How do you say this in Spanish?'}
        </p>
        <h2 className="text-3xl font-black text-white mb-8">
          {q.type === 'es-to-en' ? q.word.spanish : q.word.english}
        </h2>

        <div className="grid grid-cols-1 gap-3 w-full">
          {q.options.map((option, i) => {
            let bg = 'glass hover:bg-white/10';
            if (selectedAnswer !== null) {
              if (i === q.correctIndex) bg = 'bg-green-500/20 border-green-500/50';
              else if (i === selectedAnswer && !isCorrect) bg = 'bg-red-500/20 border-red-500/50 shake';
            }
            return (
              <button
                key={i}
                onClick={() => handleAnswer(i)}
                disabled={selectedAnswer !== null}
                className={`${bg} p-4 rounded-xl text-left font-medium transition-all border border-transparent disabled:cursor-default`}
              >
                <span className="text-white/30 mr-3">{String.fromCharCode(65 + i)}</span>
                {option}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-2xl gradient-text font-bold animate-pulse">Loading...</div></div>}>
      <QuizContent />
    </Suspense>
  );
}
