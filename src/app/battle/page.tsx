'use client';
import { Suspense, useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { PROFILES, Profile } from '@/lib/types';
import { getDayWords, dayThemes } from '@/lib/words';
import { generateQuiz, calculateScore, QuizQuestion } from '@/lib/quiz';

type BattleState = 'select' | 'p1-playing' | 'p2-ready' | 'p2-playing' | 'results';

function BattleContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const day = parseInt(searchParams.get('day') || '1');
  const words = getDayWords(day);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [opponent, setOpponent] = useState<Profile | null>(null);
  const [battleState, setBattleState] = useState<BattleState>('select');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState(10);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    const saved = localStorage.getItem('spain-trip-profile');
    if (saved) {
      const found = PROFILES.find(p => p.id === saved);
      if (found) setProfile(found);
      else router.push('/');
    } else router.push('/');
  }, [router]);

  const startBattle = (opp: Profile) => {
    setOpponent(opp);
    const q = generateQuiz(words, 10);
    setQuestions(q);
    setCurrentQ(0);
    setP1Score(0);
    setP2Score(0);
    setBattleState('p1-playing');
    setTimeLeft(10);
    setSelectedAnswer(null);
    setIsCorrect(null);
    startTimeRef.current = Date.now();
  };

  useEffect(() => {
    if (!['p1-playing', 'p2-playing'].includes(battleState) || selectedAnswer !== null) return;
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
  }, [battleState, currentQ, selectedAnswer]);

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return;
    if (timerRef.current) clearInterval(timerRef.current);

    const correct = index === questions[currentQ].correctIndex;
    const timeMs = Date.now() - startTimeRef.current;
    const points = calculateScore(correct, timeMs);

    setSelectedAnswer(index);
    setIsCorrect(correct);

    if (correct) {
      if (battleState === 'p1-playing') setP1Score(prev => prev + points);
      else setP2Score(prev => prev + points);
    }

    setTimeout(() => {
      if (currentQ + 1 >= questions.length) {
        if (battleState === 'p1-playing') {
          setBattleState('p2-ready');
        } else {
          setBattleState('results');
        }
      } else {
        setCurrentQ(prev => prev + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
        setTimeLeft(10);
        startTimeRef.current = Date.now();
      }
    }, 1000);
  };

  const startP2 = () => {
    setCurrentQ(0);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setTimeLeft(10);
    setBattleState('p2-playing');
    startTimeRef.current = Date.now();
  };

  if (!profile) return null;

  // Select opponent
  if (battleState === 'select') {
    const opponents = PROFILES.filter(p => p.id !== profile.id);
    return (
      <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col items-center justify-center relative">
        <button onClick={() => router.push('/dashboard')} className="absolute top-6 left-6 text-white/50 hover:text-white">&larr; Back</button>
        <span className="text-6xl mb-6">{'\u2694\uFE0F'}</span>
        <h1 className="text-3xl font-black gradient-text mb-2">Battle Mode</h1>
        <p className="text-white/50 mb-8">Choose your opponent</p>
        <div className="flex flex-col gap-4 w-full">
          {opponents.map(opp => (
            <button key={opp.id} onClick={() => startBattle(opp)} className="glass card-hover p-6 flex items-center gap-4">
              <span className="text-4xl">{opp.avatar_emoji}</span>
              <div className="text-left">
                <h3 className="font-bold text-lg">{opp.name}</h3>
                <p className="text-white/40 text-sm">{opp.level}</p>
              </div>
              <span className="ml-auto text-white/30">{'\u2694\uFE0F'}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // P2 ready screen
  if (battleState === 'p2-ready') {
    return (
      <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col items-center justify-center">
        <div className="glass p-6 mb-6 text-center">
          <p className="text-white/50 mb-2">{profile.name}&apos;s score</p>
          <p className="text-4xl font-black gradient-text">{p1Score}</p>
        </div>
        <span className="text-6xl mb-4">{'\u{1F504}'}</span>
        <h2 className="text-2xl font-bold mb-2">Pass to {opponent?.name}!</h2>
        <p className="text-white/50 mb-6">No peeking at the score!</p>
        <button onClick={startP2} className="btn-primary text-lg px-8 py-4">
          {opponent?.avatar_emoji} {opponent?.name}&apos;s Turn
        </button>
      </div>
    );
  }

  // Results
  if (battleState === 'results') {
    const winner = p1Score > p2Score ? profile : p1Score < p2Score ? opponent : null;
    return (
      <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col items-center justify-center">
        <span className="text-6xl mb-4 score-pop">{winner ? '\u{1F451}' : '\u{1F91D}'}</span>
        <h1 className="text-3xl font-black gradient-text mb-6 score-pop">
          {winner ? `${winner.name} wins!` : "It's a tie!"}
        </h1>
        <div className="flex gap-6 mb-8">
          <div className="glass p-6 text-center flex-1">
            <span className="text-3xl">{profile.avatar_emoji}</span>
            <p className="font-bold mt-2">{profile.name}</p>
            <p className="text-3xl font-black mt-2" style={{ color: p1Score >= p2Score ? '#06d6a0' : '#e63946' }}>{p1Score}</p>
          </div>
          <div className="flex items-center text-2xl text-white/30">VS</div>
          <div className="glass p-6 text-center flex-1">
            <span className="text-3xl">{opponent?.avatar_emoji}</span>
            <p className="font-bold mt-2">{opponent?.name}</p>
            <p className="text-3xl font-black mt-2" style={{ color: p2Score >= p1Score ? '#06d6a0' : '#e63946' }}>{p2Score}</p>
          </div>
        </div>
        <div className="flex gap-4">
          <button onClick={() => opponent && startBattle(opponent)} className="btn-primary">Rematch</button>
          <button onClick={() => router.push('/dashboard')} className="btn-secondary">Dashboard</button>
        </div>
      </div>
    );
  }

  // Playing (both P1 and P2)
  const currentPlayer = battleState === 'p1-playing' ? profile : opponent;
  const q = questions[currentQ];
  if (!q || !currentPlayer) return null;

  return (
    <div className="min-h-screen p-6 max-w-lg mx-auto flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">{currentPlayer.avatar_emoji}</span>
          <span className="font-bold text-sm">{currentPlayer.name}&apos;s turn</span>
        </div>
        <span className="text-lg font-bold gradient-text">
          {battleState === 'p1-playing' ? p1Score : p2Score}
        </span>
        <span className={`text-lg font-bold ${timeLeft <= 3 ? 'text-red-400 animate-pulse' : 'text-white/70'}`}>
          {timeLeft}s
        </span>
      </div>

      {/* Progress */}
      <div className="bg-white/5 rounded-full h-1.5 mb-6">
        <div className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full transition-all"
          style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <p className="text-white/40 text-sm mb-2">
          {q.type === 'es-to-en' ? 'What does this mean?' : 'Say it in Spanish'}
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
              <button key={i} onClick={() => handleAnswer(i)} disabled={selectedAnswer !== null}
                className={`${bg} p-4 rounded-xl text-left font-medium transition-all border border-transparent`}>
                <span className="text-white/30 mr-3">{String.fromCharCode(65 + i)}</span>{option}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function BattlePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-2xl gradient-text font-bold animate-pulse">Loading...</div></div>}>
      <BattleContent />
    </Suspense>
  );
}
