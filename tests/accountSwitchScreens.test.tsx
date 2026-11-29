// Account switch through the screens: Profile "Sign Out" -> Login as B -> Tasks tab.
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ProfileScreen from '../app/(tabs)/profile';
import LoginScreen from '../app/auth/login';
import TasksScreen from '../app/(tabs)/tasks';
import { useAuthStore } from '@/stores/authStore';
import { useTaskStore } from '@/stores/taskStore';
import { authService } from '@/services/authService';
import { profileService } from '@/services/profileService';
import { progressService } from '@/services/progressService';
import { taskService } from '@/services/taskService';
import { MOCK_PROFILE, MOCK_PROGRESS } from '@/lib/mockData';
import { Task } from '@/types';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({}) }));
jest.mock('@/lib/supabase', () => ({ IS_MOCK_MODE: false, supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const ts = '2026-01-01T00:00:00Z';
const taskOf = (user: string): Task => ({ id: `task-${user}`, user_id: user, title: `Private task of ${user}`, description: '', module_id: null, module_title: null, status: 'todo', due_date: null, created_at: ts, updated_at: ts });

beforeEach(() => {
  jest.restoreAllMocks();
  useAuthStore.setState({ userId: 'user-a', email: 'a@example.test', profile: { ...MOCK_PROFILE, user_id: 'user-a', full_name: 'Synthetic A' }, progress: MOCK_PROGRESS, isLoading: false, error: null });
  useTaskStore.setState({ tasks: [taskOf('user-a')], error: null });
  jest.spyOn(authService, 'signOut').mockResolvedValue();
  jest.spyOn(authService, 'signIn').mockResolvedValue({ userId: 'user-b', email: 'b@example.test' });
  jest.spyOn(profileService, 'getProfile').mockResolvedValue({ ...MOCK_PROFILE, user_id: 'user-b', full_name: 'Synthetic B' });
  jest.spyOn(progressService, 'getProgress').mockResolvedValue(MOCK_PROGRESS);
});

test.each([
  ['B\'s tasks load', 'ok', 'Private task of user-b'],
  ['B\'s tasks fail to load', 'fail', 'No tasks here'],
])('after switching accounts (%s) the Tasks tab never shows A\'s task', async (_label, mode, expected) => {
  if (mode === 'ok') jest.spyOn(taskService, 'getTasks').mockResolvedValue([taskOf('user-b')]);
  else jest.spyOn(taskService, 'getTasks').mockRejectedValue(new Error('offline'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  const profile = await render(<ProfileScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign Out' }));
  const buttons = alert.mock.calls[0][2]!;
  await act(async () => { await buttons.find((b) => b.text === 'Sign Out')!.onPress!(); });
  expect(mockRouter.replace).toHaveBeenCalledWith('/auth/login');
  await profile.unmount();

  const login = await render(<LoginScreen />);
  await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'b@example.test');
  await fireEvent.changeText(screen.getByPlaceholderText('Your password'), 'synthetic-password');
  await fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => expect(useAuthStore.getState().userId).toBe('user-b'));
  await login.unmount();

  await render(<TasksScreen />);
  expect(screen.queryByText('Private task of user-a')).toBeNull(); // also before B's load settles
  expect(await screen.findByText(expected)).toBeTruthy();
  expect(screen.queryByText('Private task of user-a')).toBeNull();
});
