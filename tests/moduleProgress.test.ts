// Module progress counts in Supabase mode, through the public roadmap service.
// The Supabase client is a local in-memory adapter with synthetic rows.
import { roadmapService } from '@/services/roadmapService';

const mockDb = {
  modules: [] as { id: string; learning_path_id: string; title: string; order_index: number }[],
  lessons: [] as { id: string; module_id: string }[],
  queries: [] as string[],
};
jest.mock('@/lib/supabase', () => {
  const table = (name: string) => {
    const filters: [string, string, unknown][] = [];
    const rows = () => {
      const all = name === 'learning_paths' ? [{ id: 'path-frontend', goal: 'frontend' }]
        : (mockDb as any)[name] as Record<string, unknown>[];
      return all.filter((r) => filters.every(([op, col, v]) => op === 'eq' ? r[col] === v : (v as unknown[]).includes(r[col])));
    };
    const q: any = {
      select: (cols: string) => { mockDb.queries.push(`${name}:${cols}`); return q; },
      eq: (col: string, v: unknown) => { filters.push(['eq', col, v]); return q; },
      in: (col: string, v: unknown[]) => { filters.push(['in', col, v]); return q; },
      order: () => q,
      single: async () => ({ data: rows()[0] ?? null, error: rows()[0] ? null : new Error('not found') }),
      then: (resolve: (r: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve({ data: rows(), error: null }).then(resolve, reject),
    };
    return q;
  };
  return { IS_MOCK_MODE: false, supabase: { from: table } };
});

beforeEach(() => {
  mockDb.modules = [
    { id: 'm-html', learning_path_id: 'path-frontend', title: 'HTML', order_index: 1 },
    { id: 'm-css', learning_path_id: 'path-frontend', title: 'CSS', order_index: 2 },
  ];
  mockDb.lessons = [
    { id: 'l-html-1', module_id: 'm-html' }, { id: 'l-html-2', module_id: 'm-html' }, { id: 'l-html-3', module_id: 'm-html' },
    { id: 'l-css-1', module_id: 'm-css' },
  ];
  mockDb.queries = [];
});

test('module progress counts the completed lessons that belong to each module', async () => {
  const modules = await roadmapService.getModulesForGoal('frontend', [], ['l-html-1', 'l-html-2', 'l-other']);
  expect(modules.map((m) => [m.id, m.completed_lessons, m.total_lessons])).toEqual([
    ['m-html', 2, 3],
    ['m-css', 0, 1],
  ]);
});

test('a module without lessons reports 0 of 0, and quiz-based unlocking is unchanged', async () => {
  mockDb.lessons = mockDb.lessons.filter((l) => l.module_id !== 'm-css');
  const modules = await roadmapService.getModulesForGoal('frontend', ['m-html'], ['l-html-1', 'l-html-2', 'l-html-3']);
  expect(modules.map((m) => [m.id, m.completed_lessons, m.total_lessons, m.is_completed, m.is_locked])).toEqual([
    ['m-html', 3, 3, true, false],
    ['m-css', 0, 0, false, false],
  ]);
});

test('roadmap card and module detail screen agree on the counts', async () => {
  const completed = ['l-html-2'];
  const [card] = await roadmapService.getModulesForGoal('frontend', [], completed);
  // ModuleDetailScreen renders "<done>/<total> done" from getLessonsForModule.
  const detail = await roadmapService.getLessonsForModule('m-html', completed);
  expect([card.completed_lessons, card.total_lessons]).toEqual([detail.filter((l) => l.is_completed).length, detail.length]);
  expect([card.completed_lessons, card.total_lessons]).toEqual([1, 3]);
});
