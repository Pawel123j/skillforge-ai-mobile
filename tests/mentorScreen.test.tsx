// Mentor screen when the task/project adapters fail or never answer.
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MentorScreen, { MENTOR_LOAD_TIMEOUT_MS } from '../app/(tabs)/mentor';
import { useAuthStore } from '@/stores/authStore';
import { useTaskStore } from '@/stores/taskStore';
import { useProjectStore } from '@/stores/projectStore';
import { taskService } from '@/services/taskService';
import { projectService } from '@/services/projectService';
import { MOCK_PROFILE, MOCK_PROGRESS } from '@/lib/mockData';
import { Project } from '@/types';

jest.mock('@/lib/supabase', () => ({ IS_MOCK_MODE: true, supabase: null }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }) }));
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const NO_PROJECTS_TIP = 'Start a Portfolio Project';
const ERROR_TEXT = /could not load your tasks and projects/;
const building: Project = {
  id: 'project-1', user_id: 'user-a', title: 'Synthetic site', description: '', goal: 'frontend', status: 'building',
  github_url: null, is_suggested: false, tech_stack: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
};

beforeEach(() => {
  jest.restoreAllMocks();
  useAuthStore.setState({
    isInitialized: true,
    userId: 'user-a', profile: MOCK_PROFILE,
    // 4 lessons, active today, below every streak/XP threshold
    progress: { ...MOCK_PROGRESS, completed_lessons: ['l1', 'l2', 'l3', 'l4'], last_activity_date: new Date().toISOString().split('T')[0], streak_days: 1, xp: 0 },
  });
  useTaskStore.setState({ tasks: [], error: null });
  useProjectStore.setState({ projects: [], error: null });
  jest.spyOn(taskService, 'getTasks').mockResolvedValue([]);
});

test('with a building project the mentor gives no "start a project" tip', async () => {
  jest.spyOn(projectService, 'getProjects').mockResolvedValue([building]);
  await render(<MentorScreen />);
  expect(await screen.findByText(/Personalized Insights/)).toBeTruthy();
  expect(screen.queryByText(NO_PROJECTS_TIP)).toBeNull();
  expect(screen.queryByText(ERROR_TEXT)).toBeNull();
});

test('a failed project load shows a retryable error instead of insights built on missing data', async () => {
  const load = jest.spyOn(projectService, 'getProjects').mockRejectedValueOnce(new Error('adapter unavailable'));
  await render(<MentorScreen />);
  expect(await screen.findByText(ERROR_TEXT)).toBeTruthy();
  expect(screen.queryByText(NO_PROJECTS_TIP)).toBeNull();
  expect(screen.queryByText(/Personalized Insights/)).toBeNull();
  load.mockResolvedValue([building]);
  await fireEvent.press(screen.getByRole('button', { name: 'Try Again' }));
  expect(await screen.findByText(/Personalized Insights/)).toBeTruthy();
  expect(screen.queryByText(NO_PROJECTS_TIP)).toBeNull();
});

test('an adapter that never answers ends in the same error after the timeout', async () => {
  jest.useFakeTimers();
  try {
    jest.spyOn(projectService, 'getProjects').mockReturnValue(new Promise(() => {}));
    await render(<MentorScreen />);
    expect(screen.getByText('Analyzing your progress...')).toBeTruthy();
    await act(async () => { jest.advanceTimersByTime(MENTOR_LOAD_TIMEOUT_MS); });
    expect(screen.getByText(ERROR_TEXT)).toBeTruthy();
    expect(screen.queryByText(NO_PROJECTS_TIP)).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

test('demo/empty data that loaded fine still produces the tip (existing behaviour)', async () => {
  jest.spyOn(projectService, 'getProjects').mockResolvedValue([]);
  await render(<MentorScreen />);
  expect(await screen.findByText(NO_PROJECTS_TIP)).toBeTruthy();
});

test('while the restored account is still loading, no insights are built from empty lists', async () => {
  let fail!: (e: Error) => void;
  jest.spyOn(projectService, 'getProjects').mockReturnValue(new Promise((_, reject) => { fail = reject; }));
  const account = useAuthStore.getState();
  useAuthStore.setState({ userId: null, profile: null, progress: null, isInitialized: false }); // session not restored yet
  await render(<MentorScreen />);
  expect(screen.getByText('Analyzing your progress...')).toBeTruthy(); // no empty insights while restoring
  expect(screen.queryByText(/Personalized Insights/)).toBeNull();
  await act(async () => { useAuthStore.setState({ userId: account.userId, profile: account.profile, progress: account.progress, isInitialized: true }); });
  expect(screen.getByText('Analyzing your progress...')).toBeTruthy();
  expect(screen.queryByText(NO_PROJECTS_TIP)).toBeNull();
  await act(async () => { fail(new Error('adapter unavailable')); });
  expect(await screen.findByText(ERROR_TEXT)).toBeTruthy();
  expect(screen.queryByText(NO_PROJECTS_TIP)).toBeNull();
});
