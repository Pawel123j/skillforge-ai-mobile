// Which task/project data is visible after switching from account A to account B.
import { useAuthStore } from '@/stores/authStore';
import { useTaskStore } from '@/stores/taskStore';
import { useProjectStore } from '@/stores/projectStore';
import { authService } from '@/services/authService';
import { profileService } from '@/services/profileService';
import { progressService } from '@/services/progressService';
import { taskService } from '@/services/taskService';
import { projectService } from '@/services/projectService';
import { MOCK_PROFILE, MOCK_PROGRESS } from '@/lib/mockData';
import { Project, Task } from '@/types';

jest.mock('@/lib/supabase', () => ({ IS_MOCK_MODE: false, supabase: {} }));

const ts = '2026-01-01T00:00:00Z';
const taskOf = (user: string): Task => ({ id: `task-${user}`, user_id: user, title: `Private task of ${user}`, description: '', module_id: null, module_title: null, status: 'todo', due_date: null, created_at: ts, updated_at: ts });
const projectOf = (user: string): Project => ({ id: `project-${user}`, user_id: user, title: `Private project of ${user}`, description: '', goal: 'frontend', status: 'building', github_url: null, is_suggested: false, tech_stack: [], created_at: ts, updated_at: ts });
const visibleOwners = () => [...useTaskStore.getState().tasks.map((t) => t.user_id), ...useProjectStore.getState().projects.map((p) => p.user_id)];

beforeEach(() => {
  jest.restoreAllMocks();
  // Account A is signed in and its lists are loaded.
  useAuthStore.setState({ userId: 'user-a', email: 'a@example.test', profile: { ...MOCK_PROFILE, user_id: 'user-a' }, progress: MOCK_PROGRESS, isLoading: false, error: null });
  useTaskStore.setState({ tasks: [taskOf('user-a')], error: null });
  useProjectStore.setState({ projects: [projectOf('user-a')], error: null });
  jest.spyOn(authService, 'signOut').mockResolvedValue();
  jest.spyOn(authService, 'signIn').mockResolvedValue({ userId: 'user-b', email: 'b@example.test' });
  jest.spyOn(profileService, 'getProfile').mockResolvedValue({ ...MOCK_PROFILE, user_id: 'user-b' });
  jest.spyOn(progressService, 'getProgress').mockResolvedValue(MOCK_PROGRESS);
});

async function switchToB() {
  await useAuthStore.getState().signOut(); // ProfileScreen "Sign Out"
  expect(visibleOwners()).toEqual([]); // nothing of A survives sign-out
  await useAuthStore.getState().signIn('b@example.test', 'synthetic-password'); // LoginScreen
}

test('B sees only B\'s rows after the lists load', async () => {
  jest.spyOn(taskService, 'getTasks').mockResolvedValue([taskOf('user-b')]);
  jest.spyOn(projectService, 'getProjects').mockResolvedValue([projectOf('user-b')]);
  await switchToB();
  await Promise.all([useTaskStore.getState().loadTasks('user-b'), useProjectStore.getState().loadProjects('user-b', 'frontend')]);
  expect(visibleOwners()).toEqual(['user-b', 'user-b']);
});

test('if B\'s lists fail to load, none of A\'s rows are shown to B', async () => {
  jest.spyOn(taskService, 'getTasks').mockRejectedValue(new Error('offline'));
  jest.spyOn(projectService, 'getProjects').mockRejectedValue(new Error('offline'));
  await switchToB();
  await Promise.all([useTaskStore.getState().loadTasks('user-b'), useProjectStore.getState().loadProjects('user-b', 'frontend')]);
  expect(visibleOwners()).toEqual([]);
  expect(useTaskStore.getState().error).toBe('offline');
});

test('a failed sign-out keeps A signed in with A\'s data (existing behaviour)', async () => {
  (authService.signOut as jest.Mock).mockRejectedValue(new Error('offline'));
  await expect(useAuthStore.getState().signOut()).rejects.toThrow('offline'); // ProfileScreen shows it
  expect(useAuthStore.getState().userId).toBe('user-a');
  expect(visibleOwners()).toEqual(['user-a', 'user-a']);
});
