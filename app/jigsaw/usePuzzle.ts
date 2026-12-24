'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createOrder, pictures, themes, type Picture, type ThemeId } from './book';

const STORAGE_KEY = 'paper-arcade-jigsaw';

type SavedPuzzle = { order: number[]; placed: number[] };
type SaveData = { theme: ThemeId; puzzles: Record<string, SavedPuzzle>; completed: string[]; sound: boolean };

const validTheme = (value: unknown): value is ThemeId =>
  themes.some((theme) => theme.id === value);

function validSavedPuzzle(value: unknown, count: number): SavedPuzzle | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<SavedPuzzle>;
  if (!Array.isArray(candidate.order) || !Array.isArray(candidate.placed)) return null;
  if (candidate.order.length !== count || candidate.order.some((n) => !Number.isInteger(n) || n < 0 || n >= count)) return null;
  if (new Set(candidate.order).size !== count) return null;
  const placed = candidate.placed.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < count);
  return { order: candidate.order.slice(), placed: [...new Set(placed)] };
}

export function readSave(raw: string | null): SaveData {
  const empty: SaveData = { theme: 'animals', puzzles: {}, completed: [], sound: true };
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const source = parsed.puzzles && typeof parsed.puzzles === 'object' ? parsed.puzzles : {};
    const puzzles: Record<string, SavedPuzzle> = {};
    for (const picture of pictures) {
      const valid = validSavedPuzzle(source[picture.id], picture.count);
      if (valid) puzzles[picture.id] = valid;
    }
    const validIds = new Set(pictures.map((picture) => picture.id));
    return {
      theme: validTheme(parsed.theme) ? parsed.theme : 'animals',
      puzzles,
      completed: Array.isArray(parsed.completed)
        ? [...new Set(parsed.completed.filter((id): id is string => typeof id === 'string' && validIds.has(id)))]
        : [],
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : true,
    };
  } catch {
    return empty;
  }
}

function writeSave(data: SaveData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage may be disabled or full. The in-memory game remains playable.
  }
}

let sharedAudioContext: AudioContext | null = null;

function playTone(frequencies: number[], duration = 0.1) {
  if (typeof window === 'undefined') return;
  try {
    const AudioConstructor = window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioConstructor) return;
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioConstructor();
    }
    const context = sharedAudioContext;
    if (context.state === 'suspended') void context.resume().catch(() => {});
    const now = context.currentTime;
    frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(index ? 0.035 : 0.045, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    });
  } catch {
    // Audio is optional and may be blocked by browser policy.
  }
}

export function usePuzzle() {
  const [saved, setSaved] = useState<SaveData>(() => ({
    theme: 'animals', puzzles: {}, completed: [], sound: true,
  }));
  const [ready, setReady] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const theme = saved.theme;
  const current = useMemo(() => pictures.find((picture) => picture.id === currentId) ?? null, [currentId]);
  const activePuzzle = current ? saved.puzzles[current.id] : undefined;
  const placed = activePuzzle?.placed ?? [];
  const order = activePuzzle?.order ?? [];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setSaved(readSave(window.localStorage.getItem(STORAGE_KEY)));
      } catch {
        // Storage may be unavailable. Start with the same empty state used for SSR.
      } finally {
        setReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) writeSave(saved);
  }, [ready, saved]);

  const setTheme = useCallback((id: ThemeId) => {
    setSaved((previous) => ({ ...previous, theme: id }));
    setCurrentId(null);
  }, []);

  const start = useCallback((picture: Picture) => {
    setSaved((previous) => {
      const existing = validSavedPuzzle(previous.puzzles[picture.id], picture.count);
      return {
        ...previous,
        puzzles: {
          ...previous.puzzles,
          [picture.id]: existing ?? { order: createOrder(picture.count), placed: [] },
        },
      };
    });
    setCurrentId(picture.id);
    setRoundKey((key) => key + 1);
  }, []);

  const back = useCallback(() => setCurrentId(null), []);

  const restart = useCallback(() => {
    if (!current) return;
    setSaved((previous) => ({
      ...previous,
      puzzles: { ...previous.puzzles, [current.id]: { order: createOrder(current.count), placed: [] } },
    }));
    setRoundKey((key) => key + 1);
  }, [current]);

  const next = useCallback((availablePictures: Picture[] = pictures) => {
    if (!current) return;
    const sequence = availablePictures.length ? availablePictures : pictures;
    const index = sequence.findIndex((picture) => picture.id === current.id);
    const nextPicture = sequence[(index + 1) % sequence.length];
    setSaved((previous) => ({ ...previous, theme: nextPicture.theme }));
    start(nextPicture);
  }, [current, start]);

  const place = useCallback((piece: number) => {
    if (!current || !Number.isInteger(piece) || piece < 0 || piece >= current.count) return;
    setSaved((previous) => {
      const puzzle = previous.puzzles[current.id] ?? { order: createOrder(current.count), placed: [] };
      if (puzzle.placed.includes(piece)) return previous;
      const nextPlaced = [...puzzle.placed, piece];
      const completed = nextPlaced.length === current.count && !previous.completed.includes(current.id);
      return {
        ...previous,
        puzzles: { ...previous.puzzles, [current.id]: { ...puzzle, placed: nextPlaced } },
        completed: completed ? [...previous.completed, current.id] : previous.completed,
      };
    });
    if (saved.sound) playTone(saved.puzzles[current.id]?.placed.length === current.count - 1 ? [660, 880, 1100] : [660]);
  }, [current, saved.sound, saved.puzzles]);

  const playPick = useCallback(() => { if (saved.sound) playTone([520], 0.07); }, [saved.sound]);
  const toggleSound = useCallback(() => setSaved((previous) => ({ ...previous, sound: !previous.sound })), []);

  const progress = useMemo(() => Object.fromEntries(
    Object.entries(saved.puzzles).map(([id, puzzle]) => [id, puzzle.placed.length]),
  ), [saved.puzzles]);

  return {
    ready, theme, setTheme, current, start, back, restart, next, roundKey, placed, order, place, playPick,
    sound: saved.sound, toggleSound, completed: saved.completed, progress,
  };
}
