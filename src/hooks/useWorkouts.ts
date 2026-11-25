/**
 * SQLite-backed workouts for a calendar day.
 */
import { useState, useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { getWorkoutsByDate, createWorkout, type Workout } from '@/db/database';

type Snapshot = { date: string; workouts: Workout[]; error: string | null };

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : 'Failed to load workouts';

export const useWorkouts = (date?: string) => {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const requestId = useRef(0);

  useFocusEffect(useCallback(() => {
    if (!date) return;
    let active = true;
    const id = ++requestId.current;

    void getWorkoutsByDate(date).then(
      data => {
        if (active && requestId.current === id) {
          setSnapshot({ date, workouts: data, error: null });
        }
      },
      err => {
        if (active && requestId.current === id) {
          setSnapshot({ date, workouts: [], error: errorMessage(err) });
        }
      },
    );

    return () => { active = false; };
  }, [date]));

  const loadWorkouts = useCallback(async (dateToLoad: string) => {
    const id = ++requestId.current;
    try {
      const data = await getWorkoutsByDate(dateToLoad);
      if (requestId.current === id) {
        setSnapshot({ date: dateToLoad, workouts: data, error: null });
      }
    } catch (err) {
      if (requestId.current === id) {
        setSnapshot({ date: dateToLoad, workouts: [], error: errorMessage(err) });
      }
    }
  }, []);

  const addWorkout = useCallback(async (workoutData: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newWorkout = await createWorkout(workoutData);
    setSnapshot(prev => {
      if (!prev || prev.date !== newWorkout.date) return prev;
      return {
        ...prev,
        workouts: [...prev.workouts.filter(w => w.id !== newWorkout.id), newWorkout]
          .sort((a, b) => a.time.localeCompare(b.time)),
      };
    });
    return newWorkout;
  }, []);

  const current = snapshot?.date === date ? snapshot : null;
  return {
    workouts: current?.workouts ?? [],
    loading: Boolean(date && !current),
    error: current?.error ?? null,
    addWorkout,
    refresh: date ? () => loadWorkouts(date) : undefined,
  };
};
