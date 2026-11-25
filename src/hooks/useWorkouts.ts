/**
 * useWorkouts Hook
 * Manages workout data with SQLite persistence
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { getWorkoutsByDate, createWorkout, type Workout } from '@/db/database';

export const useWorkouts = (date?: string) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkouts = useCallback(async (dateToLoad: string) => {
    try {
      setLoading(true);
      const data = await getWorkoutsByDate(dateToLoad);
      setWorkouts(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workouts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (date) {
      loadWorkouts(date);
    }
  }, [date, loadWorkouts]);

  const addWorkout = useCallback(async (workoutData: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newWorkout = await createWorkout(workoutData);
      setWorkouts(prev => [...prev, newWorkout].sort((a, b) => a.time.localeCompare(b.time)));
      return newWorkout;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to create workout');
    }
  }, []);

  return {
    workouts,
    loading,
    error,
    addWorkout,
    refresh: date ? () => loadWorkouts(date) : undefined,
  };
};
