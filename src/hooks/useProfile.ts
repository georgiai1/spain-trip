'use client';
import { useState, useEffect, useCallback } from 'react';
import { Profile, PROFILES } from '@/lib/types';

export function useProfile() {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('spain-trip-profile');
    if (saved) {
      const found = PROFILES.find(p => p.id === saved);
      if (found) setProfileState(found);
    }
    setIsLoaded(true);
  }, []);

  const setProfile = useCallback((p: Profile) => {
    localStorage.setItem('spain-trip-profile', p.id);
    setProfileState(p);
  }, []);

  const clearProfile = useCallback(() => {
    localStorage.removeItem('spain-trip-profile');
    setProfileState(null);
  }, []);

  return { profile, setProfile, clearProfile, isLoaded };
}
