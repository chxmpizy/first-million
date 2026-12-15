import { useEffect } from 'react';

import { usePeriodMap } from '@/lib/plan-queries';
import { useSettings, useTasks } from '@/lib/queries';
import { applyTaskReminders } from '@/lib/reminders';

/** Keeps per-task reminders in step with the tasks: runs on app start and after every save / delete / plan change. */
export function TaskReminderSync() {
  const tasks = useTasks();
  const settings = useSettings();
  const periods = usePeriodMap();
  const list = tasks.data;
  const wake = settings.data?.wake;
  const bed = settings.data?.bed;
  useEffect(() => {
    if (!list || !wake || !bed) return;
    applyTaskReminders({ tasks: list, periods, wake, bed });
  }, [list, periods, wake, bed]);
  return null;
}
