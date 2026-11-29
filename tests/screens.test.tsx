import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import LessonScreen from '../app/lesson/[id]';
import ModuleScreen from '../app/module/[id]';
import QuizScreen from '../app/quiz/[moduleId]';
import RoadmapScreen from '../app/(tabs)/roadmap';
import DashboardScreen from '../app/(tabs)/dashboard';
import OnboardingScreen from '../app/onboarding';
import { useAuthStore } from '@/stores/authStore';
import { MOCK_PROFILE, MOCK_PROGRESS, MOCK_LESSONS, MOCK_MODULES } from '@/lib/mockData';
import { roadmapService } from '@/services/roadmapService';
import { quizService } from '@/services/quizService';
import { profileService } from '@/services/profileService';
import { GoalLabels, SkillLevelLabels, DailyTimeLabels } from '@/constants';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => false) };
let mockParams = { id: 'lesson-test', moduleId: 'module-test' };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/lib/supabase', () => ({ IS_MOCK_MODE: true, supabase: null }));
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

beforeEach(() => {
  jest.restoreAllMocks();
  mockParams = { id: 'lesson-test', moduleId: 'module-test' };
  mockRouter.canGoBack.mockReturnValue(false);
  useAuthStore.setState({ userId: MOCK_PROFILE.user_id, profile: MOCK_PROFILE, progress: { ...MOCK_PROGRESS, completed_lessons: [] } });
});

test('missing lesson resolves loading to an error', async () => {
  jest.spyOn(roadmapService, 'getLessonById').mockResolvedValue(null);
  await render(<LessonScreen />);
  expect(await screen.findByText(/Lesson unavailable/)).toBeTruthy();
  expect(screen.queryByText('Loading lesson...')).toBeNull();
});

test.each([
  ['a link with no history', false, 'replace', '/(tabs)/roadmap'],
  ['in-app navigation', true, 'back', undefined],
] as const)('missing lesson opened from %s offers a way to another lesson', async (_entry, canGoBack, method, target) => {
  mockRouter.canGoBack.mockReturnValue(canGoBack);
  jest.spyOn(roadmapService, 'getLessonById').mockResolvedValue(null);
  await render(<LessonScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Choose another lesson' }));
  expect(mockRouter[method]).toHaveBeenCalledTimes(1);
  if (target) expect(mockRouter.replace).toHaveBeenCalledWith(target);
  expect(mockRouter[method === 'back' ? 'replace' : 'back']).not.toHaveBeenCalled();
});

test.each([
  ['module', 'link', false],
  ['module', 'in-app', true],
  ['quiz', 'link', false],
  ['quiz', 'in-app', true],
] as const)('unknown %s opened from a %s offers a way to another module', async (screenName, _entry, canGoBack) => {
  mockRouter.canGoBack.mockReturnValue(canGoBack);
  if (screenName === 'module') {
    jest.spyOn(roadmapService, 'getModuleById').mockResolvedValue(null);
    jest.spyOn(roadmapService, 'getLessonsForModule').mockResolvedValue([]);
    await render(<ModuleScreen />);
  } else {
    jest.spyOn(quizService, 'getQuestionsForModule').mockResolvedValue([]);
    await render(<QuizScreen />);
  }
  await fireEvent.press(await screen.findByRole('button', { name: 'Choose another module' }));
  if (canGoBack) {
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  } else {
    expect(mockRouter.replace).toHaveBeenCalledWith('/(tabs)/roadmap');
    expect(mockRouter.back).not.toHaveBeenCalled();
  }
});

test('existing lesson shows its content and no error action', async () => {
  jest.spyOn(roadmapService, 'getLessonById').mockResolvedValue({ ...MOCK_LESSONS[0], id: mockParams.id });
  await render(<LessonScreen />);
  expect(await screen.findByText('Mark as Completed ✓')).toBeTruthy();
  expect(screen.queryByText(/Lesson unavailable/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Choose another lesson' })).toBeNull();
});

test('lesson completion follows updated user progress', async () => {
  jest.spyOn(roadmapService, 'getLessonById').mockResolvedValue({ ...MOCK_LESSONS[0], id: mockParams.id });
  await render(<LessonScreen />);
  expect(await screen.findByText('Mark as Completed ✓')).toBeTruthy();
  await act(() => useAuthStore.getState().updateProgress({ ...MOCK_PROGRESS, completed_lessons: [mockParams.id] }));
  expect(screen.getByText('Lesson Completed!')).toBeTruthy();
});

test('changing lesson ids hides the old lesson until the new request completes', async () => {
  const load = jest.spyOn(roadmapService, 'getLessonById').mockResolvedValue({ ...MOCK_LESSONS[0], title: 'First lesson' });
  const view = await render(<LessonScreen />);
  await screen.findByText('First lesson');
  let finish!: (value: typeof MOCK_LESSONS[number]) => void;
  load.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  mockParams = { ...mockParams, id: 'second-lesson' };
  await view.rerender(<LessonScreen />);
  expect(screen.queryByText('First lesson')).toBeNull();
  expect(screen.getByText('Loading lesson...')).toBeTruthy();
  await act(() => finish({ ...MOCK_LESSONS[0], id: 'second-lesson', title: 'Second lesson' }));
  expect(await screen.findByText('Second lesson')).toBeTruthy();
});

test('changing quiz modules resets answered questions and score', async () => {
  const question = { id: 'q1', module_id: 'first', question: 'First question', options: ['Correct answer', 'Other answer'], correct_index: 0, explanation: 'First explanation' };
  jest.spyOn(quizService, 'getQuestionsForModule').mockResolvedValue([question]);
  const view = await render(<QuizScreen />);
  await screen.findByText('First question');
  await fireEvent.press(screen.getByText('Correct answer'));
  expect(screen.getByText('✓ Correct!')).toBeTruthy();
  jest.spyOn(quizService, 'getQuestionsForModule').mockResolvedValue([{ ...question, id: 'q2', question: 'Second question' }]);
  mockParams = { ...mockParams, moduleId: 'second' };
  await view.rerender(<QuizScreen />);
  await screen.findByText('Second question');
  expect(screen.queryByText('✓ Correct!')).toBeNull();
  expect(screen.queryByText('See Results →')).toBeNull();
});

test('module uses service metadata and refreshes completed lessons without remounting', async () => {
  jest.spyOn(roadmapService, 'getModuleById').mockResolvedValue({ ...Object.values(MOCK_MODULES).flat()[0], title: 'Server module' });
  const load = jest.spyOn(roadmapService, 'getLessonsForModule').mockResolvedValue([]);
  await render(<ModuleScreen />);
  expect(await screen.findByText('Server module')).toBeTruthy();
  await act(() => useAuthStore.getState().updateProgress({ ...MOCK_PROGRESS, completed_lessons: ['new-lesson'] }));
  await waitFor(() => expect(load).toHaveBeenLastCalledWith(mockParams.id, ['new-lesson']));
  await screen.findByText('Server module');
});

test.each(['empty', 'failed'])('%s quiz displays an error instead of dereferencing a missing question', async (outcome) => {
  const load = jest.spyOn(quizService, 'getQuestionsForModule');
  if (outcome === 'empty') load.mockResolvedValue([]);
  else load.mockRejectedValue(new Error('offline'));
  await render(<QuizScreen />);
  expect(await screen.findByText(/Quiz unavailable/)).toBeTruthy();
});

test('roadmap reloads when completion unlocks the next module', async () => {
  const load = jest.spyOn(roadmapService, 'getModulesForGoal').mockResolvedValue([]);
  await render(<RoadmapScreen />);
  await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
  await act(() => useAuthStore.getState().updateProgress({ ...MOCK_PROGRESS, completed_modules: ['first-module'] }));
  await waitFor(() => expect(load).toHaveBeenLastCalledWith(MOCK_PROFILE.learning_goal, ['first-module'], MOCK_PROGRESS.completed_lessons));
});

test('failed onboarding stays on the form and allows a retry', async () => {
  jest.spyOn(profileService, 'completeOnboarding').mockRejectedValue(new Error('offline'));
  await render(<OnboardingScreen />);
  await fireEvent.press(screen.getByText(GoalLabels.frontend));
  await fireEvent.press(screen.getByText('Continue'));
  await fireEvent.press(screen.getByText(SkillLevelLabels.beginner));
  await fireEvent.press(screen.getByText('Continue'));
  await fireEvent.press(screen.getByText(DailyTimeLabels[30]));
  await fireEvent.press(screen.getByText('Start Learning 🚀'));
  expect(await screen.findByText(/Could not save your learning plan/)).toBeTruthy();
  expect(mockRouter.replace).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Start Learning 🚀' })).toBeEnabled();
});

test('failed quiz save keeps answers and only shows results after a successful retry', async () => {
  jest.spyOn(quizService, 'getQuestionsForModule').mockResolvedValue([{ id: 'q', module_id: 'module-test', question: 'Retry question', options: ['Correct', 'Wrong'], correct_index: 0, explanation: 'Explanation' }]);
  const save = jest.spyOn(quizService, 'finishQuiz').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ result: { score: 1, passed: true } as any, progress: null as any });
  await render(<QuizScreen />);
  await screen.findByText('Retry question');
  jest.spyOn(quizService, 'answerQuestion').mockResolvedValue({ correct: true, chosen_index: 0, correct_index: 0, explanation: 'Explanation' } as any);
  await fireEvent.press(screen.getByText('Correct'));
  await fireEvent.press(await screen.findByText('See Results →'));
  expect(await screen.findByText(/Could not save quiz progress/)).toBeTruthy();
  expect(screen.queryByText('Quiz Passed!')).toBeNull();
  await fireEvent.press(screen.getByText('Retry saving result'));
  expect(await screen.findByText('Quiz Passed!')).toBeTruthy();
  expect(save).toHaveBeenCalledTimes(2);
});

test('dashboard handles a failed roadmap load instead of leaving the rejection unhandled', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => { unhandled.push(reason); };
  process.on('unhandledRejection', onUnhandled);
  try {
    const load = jest.spyOn(roadmapService, 'getModulesForGoal').mockRejectedValue(new Error('offline'));
    await render(<DashboardScreen />);
    await waitFor(() => expect(load).toHaveBeenCalled());
    expect(await screen.findByText(/Welcome back/)).toBeTruthy();
    await new Promise((resolve) => setImmediate(resolve));
    expect(unhandled).toEqual([]);
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
});

test('demo quiz exists for demo modules only, like the database', async () => {
  const { MOCK_MODULES } = jest.requireActual('@/lib/mockData');
  const demoModule = Object.values(MOCK_MODULES as Record<string, { id: string }[]>).flat()[0];
  expect((await quizService.getQuestionsForModule(demoModule.id)).length).toBeGreaterThan(0);
  expect(await quizService.getQuestionsForModule('unknown-module')).toEqual([]);
});
