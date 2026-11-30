import { useLiveQuery } from 'dexie-react-hooks';
import { completionRepo } from '../repositories/completionRepo';
import { habitRepo } from '../repositories/habitRepo';

export function useHabitSnapshot() {
  const habits = useLiveQuery(() => habitRepo.listActiveHabits(), []);
  const completions = useLiveQuery(() => completionRepo.listActiveCompletions(), []);

  return {
    habits: habits ?? [],
    completions: completions ?? [],
    loading: habits === undefined || completions === undefined,
  };
}
