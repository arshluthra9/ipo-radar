'use client';

import { useEffect } from 'react';

const STORAGE_KEY = 'ipo-radar-sounds';

export default function InteractionSounds() {
  useEffect(() => {
    let audioContext: AudioContext | null = null;
    let lastPlayed = 0;

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest('button, a[href], [role="button"], [role="switch"], summary, [data-sound-click]');
      if (!control || control.getAttribute('aria-disabled') === 'true' || (control instanceof HTMLButtonElement && control.disabled)) return;
      try {
        if (window.localStorage.getItem(STORAGE_KEY) === 'off') return;
      } catch {}
      const now = performance.now();
      if (now - lastPlayed < 65) return;
      lastPlayed = now;

      try {
        const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        audioContext ||= new AudioContextClass();
        if (audioContext.state === 'suspended') void audioContext.resume();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(1050, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(760, audioContext.currentTime + 0.025);
        gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.035, audioContext.currentTime + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.035);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.04);
      } catch {
        // Sound is an optional enhancement; it must never interrupt an interaction.
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
      if (audioContext && audioContext.state !== 'closed') void audioContext.close();
    };
  }, []);

  return null;
}
