// Completing a task through the public task store (as TasksScreen does).
import { useTaskStore } from '@/stores/taskStore';
import { taskService } from '@/services/taskService';
import { Task } from '@/types';

jest.mock('@/lib/supabase', () => ({ IS_MOCK_MODE: true, supabase: null }));

const task = (status: Task['status']): Task => ({
  id: 'task-1', user_id: 'user-a', title: 'Synthetic task', description: '', status,
  module_id: null, module_title: null, due_date: null,
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
} as Task);
const doneCount = () => useTaskStore.getState().tasks.filter((t) => t.status === 'done').length;

beforeEach(() => {
  jest.restoreAllMocks();
  useTaskStore.setState({ tasks: [task('in_progress')], error: null });
});

test('completing a task marks it done once; completing it again is a no-op', async () => {
  const save = jest.spyOn(taskService, 'updateTaskStatus').mockResolvedValue();
  await useTaskStore.getState().setTaskStatus('task-1', 'done');
  await useTaskStore.getState().setTaskStatus('task-1', 'done');
  expect(doneCount()).toBe(1);
  expect(save).toHaveBeenCalledTimes(1); // the same status is not saved twice
  expect(useTaskStore.getState().error).toBeNull();
});

test('a failed completion restores the previous status so it can be completed again', async () => {
  const save = jest.spyOn(taskService, 'updateTaskStatus').mockRejectedValueOnce(new Error('offline'));
  await useTaskStore.getState().setTaskStatus('task-1', 'done');
  expect(useTaskStore.getState().tasks[0].status).toBe('in_progress');
  expect(useTaskStore.getState().error).toBe('offline');
  save.mockResolvedValue();
  await useTaskStore.getState().setTaskStatus('task-1', 'done'); // the retry
  expect(doneCount()).toBe(1);
});

test('while a save is pending, another change is ignored and a failure restores the previous status', async () => {
  let fail!: (e: Error) => void;
  const save = jest.spyOn(taskService, 'updateTaskStatus')
    .mockImplementationOnce(() => new Promise((_, reject) => { fail = reject; }));
  const first = useTaskStore.getState().setTaskStatus('task-1', 'done');
  await useTaskStore.getState().setTaskStatus('task-1', 'todo'); // one write per task at a time
  expect(save).toHaveBeenCalledTimes(1);
  fail(new Error('offline'));
  await first;
  expect(useTaskStore.getState().tasks[0].status).toBe('in_progress');
  expect(useTaskStore.getState().error).toBe('offline');
});
