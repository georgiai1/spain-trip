import { Word } from './words';

export interface QuizQuestion {
  word: Word;
  options: string[];
  correctIndex: number;
  type: 'es-to-en' | 'en-to-es';
}

// Generate quiz questions from a set of words
export function generateQuiz(words: Word[], count: number = 10): QuizQuestion[] {
  const shuffled = [...words].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, words.length));

  return selected.map(word => {
    const type: 'es-to-en' | 'en-to-es' = Math.random() > 0.5 ? 'es-to-en' : 'en-to-es';

    // Get 3 wrong answers from other words
    const otherWords = words.filter(w => w.id !== word.id);
    const wrongAnswers = otherWords
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(w => type === 'es-to-en' ? w.english : w.spanish);

    const correctAnswer = type === 'es-to-en' ? word.english : word.spanish;
    const allOptions = [...wrongAnswers, correctAnswer].sort(() => Math.random() - 0.5);

    return {
      word,
      options: allOptions,
      correctIndex: allOptions.indexOf(correctAnswer),
      type,
    };
  });
}

// Calculate score based on correctness and speed
export function calculateScore(correct: boolean, timeMs: number): number {
  if (!correct) return 0;
  // Max 100 points, decreasing with time (10 second window)
  const timeBonus = Math.max(0, 100 - Math.floor(timeMs / 100));
  return Math.max(10, timeBonus); // Minimum 10 points if correct
}
