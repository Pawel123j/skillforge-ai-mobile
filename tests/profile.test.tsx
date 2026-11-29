import React from 'react';
import { Alert, Platform } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ProfileScreen from '../app/(tabs)/profile';
import { useAuthStore } from '@/stores/authStore';
import { MOCK_PROFILE, MOCK_PROGRESS } from '@/lib/mockData';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/lib/supabase', () => ({ IS_MOCK_MODE: true, supabase: null }));
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const signOut = jest.fn(async () => {});
const g = globalThis as unknown as { window: { confirm?: (message?: string) => boolean } };
const originalConfirm = g.window.confirm;
let confirm: jest.Mock;

beforeEach(() => {
  jest.restoreAllMocks();
  confirm = jest.fn();
  g.window.confirm = confirm;
  useAuthStore.setState({ userId: 'demo-user', email: 'demo@example.org', profile: MOCK_PROFILE, progress: MOCK_PROGRESS, isLoading: false, signOut });
});

afterAll(() => {
  g.window.confirm = originalConfirm;
});

const pressSignOut = () => fireEvent.press(screen.getByRole('button', { name: 'Sign Out' }));

describe('on web', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });

  test('confirming signs out and navigates to the login screen', async () => {
    confirm.mockReturnValue(true);
    const alert = jest.spyOn(Alert, 'alert');
    await render(<ProfileScreen />);
    await pressSignOut();
    expect(confirm).toHaveBeenCalledWith('Are you sure you want to sign out?');
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/auth/login'));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(alert).not.toHaveBeenCalled();
  });

  test('cancelling neither signs out nor navigates', async () => {
    confirm.mockReturnValue(false);
    await render(<ProfileScreen />);
    await pressSignOut();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(signOut).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});

test('native keeps the Alert confirmation and signs out only from its destructive button', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(<ProfileScreen />);
  await pressSignOut();
  expect(confirm).not.toHaveBeenCalled();
  expect(signOut).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0][2]!;
  expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Sign Out']);
  await buttons[1].onPress!();
  expect(signOut).toHaveBeenCalledTimes(1);
  expect(mockRouter.replace).toHaveBeenCalledWith('/auth/login');
});
