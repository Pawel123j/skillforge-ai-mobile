import { supabase, IS_MOCK_MODE } from '@/lib/supabase';
import { MOCK_LEARNING_PATHS, MOCK_MODULES, MOCK_LESSONS } from '@/lib/mockData';
import { LearningPath, Module, Lesson, LearningGoal, ModuleWithProgress, LessonWithProgress } from '@/types';

export const roadmapService = {
  async getModuleById(moduleId: string): Promise<Module | null> {
    if (IS_MOCK_MODE) {
      return Object.values(MOCK_MODULES).flat().find((module) => module.id === moduleId) ?? null;
    }
    const { data, error } = await supabase!.from('modules').select('*').eq('id', moduleId).maybeSingle();
    if (error) throw error;
    return data as Module | null;
  },

  async getLearningPaths(): Promise<LearningPath[]> {
    if (IS_MOCK_MODE) return MOCK_LEARNING_PATHS;

    const { data, error } = await supabase!.from('learning_paths').select('*').order('goal');
    if (error) throw error;
    return data as LearningPath[];
  },

  async getModulesForGoal(goal: LearningGoal, completedModules: string[], completedLessons: string[]): Promise<ModuleWithProgress[]> {
    if (IS_MOCK_MODE) {
      const modules = MOCK_MODULES[goal] ?? [];
      return buildModulesWithProgress(modules, completedModules, completedLessons);
    }

    const path = await supabase!
      .from('learning_paths')
      .select('id')
      .eq('goal', goal)
      .single();

    if (path.error) throw path.error;

    const { data, error } = await supabase!
      .from('modules')
      .select('*')
      .eq('learning_path_id', path.data.id)
      .order('order_index');

    if (error) throw error;
    const modules = data as Module[];
    if (!modules.length) return [];

    const lessons = await supabase!
      .from('lessons')
      .select('id, module_id')
      .in('module_id', modules.map((m) => m.id));

    if (lessons.error) throw lessons.error;
    return buildModulesWithProgress(modules, completedModules, completedLessons, lessons.data, 0);
  },

  async getLessonsForModule(moduleId: string, completedLessons: string[]): Promise<LessonWithProgress[]> {
    if (IS_MOCK_MODE) {
      const lessons = MOCK_LESSONS.filter((l) => l.module_id === moduleId);
      return lessons.map((l) => ({
        ...l,
        is_completed: completedLessons.includes(l.id),
        completed_at: completedLessons.includes(l.id) ? new Date().toISOString() : null,
      }));
    }

    const { data, error } = await supabase!
      .from('lessons')
      .select('*')
      .eq('module_id', moduleId)
      .order('order_index');

    if (error) throw error;

    return (data as Lesson[]).map((l) => ({
      ...l,
      is_completed: completedLessons.includes(l.id),
      completed_at: completedLessons.includes(l.id) ? new Date().toISOString() : null,
    }));
  },

  async getLessonById(lessonId: string): Promise<Lesson | null> {
    if (IS_MOCK_MODE) {
      return MOCK_LESSONS.find((l) => l.id === lessonId) ?? null;
    }

    const { data, error } = await supabase!
      .from('lessons')
      .select('*')
      .eq('id', lessonId)
      .single();

    if (error) return null;
    return data as Lesson;
  },
};

function buildModulesWithProgress(
  modules: Module[],
  completedModules: string[],
  completedLessons: string[],
  lessons: Pick<Lesson, 'id' | 'module_id'>[] = MOCK_LESSONS,
  // Demo data lists lessons for only some modules; those keep showing 4.
  totalWhenEmpty = 4
): ModuleWithProgress[] {
  return modules.map((mod, index) => {
    const moduleLessons = lessons.filter((l) => l.module_id === mod.id);
    const totalLessons = moduleLessons.length || totalWhenEmpty;
    const completedCount = moduleLessons.filter((l) => completedLessons.includes(l.id)).length;

    const isCompleted = completedModules.includes(mod.id);
    // First module always unlocked; subsequent ones unlock when previous is complete
    const isLocked = index > 0 && !completedModules.includes(modules[index - 1].id);

    return {
      ...mod,
      completed_lessons: completedCount,
      total_lessons: totalLessons,
      is_completed: isCompleted,
      is_locked: isLocked,
    };
  });
}
