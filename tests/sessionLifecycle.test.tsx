// Session lifecycle through the real supabase-js client. Network calls go to an
// in-memory Auth/PostgREST adapter (no hosted Supabase, synthetic users only).
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import RootLayout from '../app/_layout';
import Index from '../app/index';
import LoginScreen from '../app/auth/login';
import RegisterScreen from '../app/auth/register';
import { useAuthStore } from '@/stores/authStore';
import { useTaskStore } from '@/stores/taskStore';
import { Task } from '@/types';
import { supabase } from '@/lib/supabase';

type Mode = { refresh: 'accept' | 'reject'; signup: 'confirm' | 'session'; expiresIn: number; onboarded: boolean };
type Backend = { mode: Mode; storage: Map<string, string>; calls: string[] };

jest.mock('@/lib/supabase', () => {
  const { createClient } = jest.requireActual('@supabase/supabase-js');
  // Lives inside the factory: jest.mock is hoisted above module-level constants.
  const mockBackend: Backend = { mode: { refresh: 'accept', signup: 'confirm', expiresIn: 3600, onboarded: true }, storage: new Map(), calls: [] };
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const user = (id: string, email: string) => ({ id, email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' });
  const session = (id: string, email: string) => {
    const exp = Math.floor(Date.now() / 1000) + mockBackend.mode.expiresIn;
    return {
      access_token: `${b64({ alg: 'none' })}.${b64({ sub: id, exp, role: 'authenticated' })}.sig`,
      refresh_token: `refresh-${id}-${exp}`, token_type: 'bearer',
      expires_in: mockBackend.mode.expiresIn, expires_at: exp, user: user(id, email),
    };
  };
  const json = (status: number, body: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const rows: Record<string, (id: string) => object> = {
    profiles: (id) => ({ id: `p-${id}`, user_id: id, full_name: 'Synthetic User', learning_goal: 'frontend', skill_level: 'beginner', daily_time_minutes: 30, onboarding_completed: mockBackend.mode.onboarded, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }),
    user_progress: (id) => ({ id: `g-${id}`, user_id: id, xp: 0, level: 1, streak_days: 0, last_activity_date: null, completed_lessons: [], completed_modules: [], current_module_id: null, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }),
  };
  const fetch = async (input: string, init: { method?: string; body?: string; headers?: Record<string, string> } = {}) => {
    const url = new URL(String(input));
    const body = init.body ? JSON.parse(init.body) : {};
    mockBackend.calls.push(`${init.method ?? 'GET'} ${url.pathname}${url.search.startsWith('?grant_type') ? url.search : ''}`);
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
      return json(200, session('user-a', body.email));
    }
    if (url.pathname === '/auth/v1/token') {
      const id = String(body.refresh_token).split('-').slice(1, 3).join('-');
      return mockBackend.mode.refresh === 'accept'
        ? json(200, session(id, `${id}@example.test`))
        : json(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' });
    }
    if (url.pathname === '/auth/v1/signup') {
      return mockBackend.mode.signup === 'session'
        ? json(200, session('user-b', body.email))
        : json(200, user('user-b', body.email));
    }
    if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204 });
    const table = url.pathname.replace('/rest/v1/', '');
    const id = (url.searchParams.get('user_id') ?? '').replace('eq.', '');
    if (rows[table]) return json(200, [rows[table](id)]);
    return json(200, []);
  };
  const storage = {
    getItem: async (k: string) => mockBackend.storage.get(k) ?? null,
    setItem: async (k: string, v: string) => { mockBackend.storage.set(k, v); },
    removeItem: async (k: string) => { mockBackend.storage.delete(k); },
  };
  return {
    __backend: mockBackend,
    IS_MOCK_MODE: false,
    supabase: createClient('http://127.0.0.1:54321', 'synthetic-anon-key', {
      auth: { storage, autoRefreshToken: false, persistSession: true, detectSessionInUrl: false },
      global: { fetch },
    }),
  };
});

const mockBackend: Backend = jest.requireMock('@/lib/supabase').__backend;
const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => {
  function Stack() { return null; }
  Stack.Screen = function Screen() { return null; };
  return { Stack, useRouter: () => mockRouter, useLocalSearchParams: () => ({}) };
});
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const storedSession = () => [...mockBackend.storage.keys()].some((k) => k.endsWith('-auth-token'));
const loginCalls = () => mockRouter.replace.mock.calls.filter(([to]) => to === '/auth/login').length;

beforeEach(async () => {
  mockBackend.mode = { refresh: 'accept', signup: 'confirm', expiresIn: 3600, onboarded: true };
  mockBackend.storage.clear();
  useAuthStore.setState({ userId: null, email: null, profile: null, progress: null, isLoading: false, isInitialized: false, error: null });
  await render(<RootLayout />);
  await waitFor(() => expect(useAuthStore.getState().isInitialized).toBe(true));
  mockBackend.calls = [];
  mockRouter.replace.mockClear();
});

// Signs in through LoginScreen and follows its navigation through the `/` route
// guard (as expo-router would); returns the screen the user finally lands on.
async function signInThroughLoginScreen() {
  await render(<LoginScreen />);
  await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'user-a@example.test');
  await fireEvent.changeText(screen.getByPlaceholderText('Your password'), 'synthetic-password');
  await fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
  expect(useAuthStore.getState().userId).toBe('user-a');
  let target = mockRouter.replace.mock.calls[0][0];
  if (target === '/') {
    mockRouter.replace.mockClear();
    const guard = await render(<Index />);
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
    target = mockRouter.replace.mock.calls[0][0];
    await guard.unmount(); // expo-router replaces the guard with the target screen
  }
  mockRouter.replace.mockClear();
  return target;
}

describe('return to login after the local session expires', () => {
  test('rejected refresh of an expired session clears the account and opens login once', async () => {
    mockBackend.mode.expiresIn = -60; // access token already expired: refresh token is the only credential
    await signInThroughLoginScreen();
    useTaskStore.setState({ tasks: [{ id: 'task-a', user_id: 'user-a', title: 'Private task of A' } as Task] });
    mockBackend.mode.refresh = 'reject';
    await act(async () => { await supabase!.auth.refreshSession(); }); // what the auto-refresh tick does
    expect(storedSession()).toBe(false);
    expect(useTaskStore.getState().tasks).toEqual([]); // the expired account's lists are gone too
    expect(useAuthStore.getState()).toMatchObject({ userId: null, email: null, profile: null, progress: null });
    expect(loginCalls()).toBe(1);
  });

  test('a successful refresh for the same user keeps the user where they are', async () => {
    mockBackend.mode.expiresIn = -60;
    await signInThroughLoginScreen();
    await act(async () => { await supabase!.auth.refreshSession(); });
    expect(storedSession()).toBe(true);
    expect(useAuthStore.getState()).toMatchObject({ userId: 'user-a' });
    expect(useAuthStore.getState().profile?.user_id).toBe('user-a');
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  test('explicit sign-out stays owned by the caller (layout does not navigate as well)', async () => {
    await signInThroughLoginScreen();
    await act(() => useAuthStore.getState().signOut());
    expect(storedSession()).toBe(false);
    expect(useAuthStore.getState().userId).toBeNull();
    expect(loginCalls()).toBe(0);
  });
});

describe('resuming an interrupted onboarding', () => {
  test('signing in with an unfinished onboarding resumes onboarding', async () => {
    mockBackend.mode.onboarded = false;
    expect(await signInThroughLoginScreen()).toBe('/onboarding');
  });

  test('signing in with a finished onboarding opens the dashboard', async () => {
    expect(await signInThroughLoginScreen()).toBe('/(tabs)/dashboard');
  });

  test('restarting the app with a stored session and unfinished onboarding resumes onboarding', async () => {
    mockBackend.mode.onboarded = false;
    await signInThroughLoginScreen();
    await act(async () => { useAuthStore.setState({ userId: null, profile: null, progress: null, isInitialized: false }); });
    await act(() => useAuthStore.getState().initialize()); // cold start restores the stored session
    await render(<Index />);
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/onboarding'));
  });
});

describe('waiting for email confirmation vs an active session', () => {
  async function registerAccountB() {
    await render(<RegisterScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('Alex Chen'), 'Synthetic B');
    await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'user-b@example.test');
    await fireEvent.changeText(screen.getByPlaceholderText('Minimum 8 characters'), 'synthetic-password');
    await fireEvent.changeText(screen.getByPlaceholderText('Repeat your password'), 'synthetic-password');
    await fireEvent.press(screen.getByRole('button', { name: 'Create Account' }));
  }

  test('without a previous session: confirmation screen, nobody signed in', async () => {
    await registerAccountB();
    expect(await screen.findByText('Check your email')).toBeTruthy();
    expect(storedSession()).toBe(false);
    expect(useAuthStore.getState().userId).toBeNull();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  test('with account A signed in: confirmation leaves no restorable session for A', async () => {
    await signInThroughLoginScreen();
    expect(storedSession()).toBe(true);
    useTaskStore.setState({ tasks: [{ id: 'task-a', user_id: 'user-a', title: 'Private task of A' } as Task] });
    await registerAccountB();
    expect(await screen.findByText('Check your email')).toBeTruthy();
    expect(useAuthStore.getState().userId).toBeNull();
    expect(storedSession()).toBe(false);
    expect(mockBackend.calls).toContain('POST /auth/v1/logout');
    expect(useTaskStore.getState().tasks).toEqual([]);
    expect(mockRouter.replace).not.toHaveBeenCalled(); // the confirmation message stays visible
    await act(() => useAuthStore.getState().initialize()); // app reload
    expect(useAuthStore.getState().userId).toBeNull();
  });

  test('signup that returns a session still signs the new account in', async () => {
    mockBackend.mode.signup = 'session';
    await registerAccountB();
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/onboarding'));
    expect(useAuthStore.getState().userId).toBe('user-b');
    expect(storedSession()).toBe(true);
    expect(mockBackend.calls).not.toContain('POST /auth/v1/logout');
  });
});
