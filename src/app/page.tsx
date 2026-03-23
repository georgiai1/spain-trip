'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Profile, PROFILES } from '@/lib/types';

const GREETINGS = [
  'El fuego del grupo',
  'La energia pura',
  'Siempre en el blanco',
];

export default function Home() {
  const router = useRouter();
  const [savedProfile, setSavedProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('spain-trip-profile');
    if (saved) {
      const found = PROFILES.find(p => p.id === saved);
      if (found) setSavedProfile(found);
    }
    setLoaded(true);
  }, []);

  const selectProfile = (profile: Profile) => {
    localStorage.setItem('spain-trip-profile', profile.id);
    router.push('/dashboard');
  };

  if (!loaded) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-2xl gradient-text font-bold">VAMOS!</div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      {savedProfile && (
        <button
          onClick={() => router.push('/dashboard')}
          className="fixed top-6 right-6 glass px-4 py-2 text-sm font-medium hover:bg-white/10 transition-colors z-10"
        >
          Continue as {savedProfile.avatar_emoji} {savedProfile.name} &rarr;
        </button>
      )}

      <div className="text-center mb-12 slide-up">
        <h1 className="text-7xl font-black gradient-text mb-2">VAMOS!</h1>
        <div className="flex items-center justify-center gap-2 text-lg text-white/60">
          <span>Spanish Street Survival</span>
        </div>
        <p className="text-white/40 mt-2">7 days. 350 words. 3 amigos. 1 amazing trip.</p>
      </div>

      <p className="text-xl text-white/70 mb-8 font-medium">Pick your amigo</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
        {PROFILES.map((profile, i) => (
          <button
            key={profile.id}
            onClick={() => selectProfile(profile)}
            className="glass card-hover p-8 text-center flex flex-col items-center gap-4 slide-up"
            style={{ animationDelay: `${i * 0.15}s`, animationFillMode: 'both' }}
          >
            <span className="text-6xl">{profile.avatar_emoji}</span>
            <div>
              <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
              <p className="text-white/50 text-sm">aka {profile.real_name}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
              profile.level === 'intermediate'
                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            }`}>
              {profile.level}
            </span>
            <p className="text-white/40 text-sm italic">{GREETINGS[i]}</p>
          </button>
        ))}
      </div>

      <p className="text-white/20 text-sm mt-12">Spain Trip 2026 - Vesko, Georgi & Atanas</p>
    </div>
  );
}
