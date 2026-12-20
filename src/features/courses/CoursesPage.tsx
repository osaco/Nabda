import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileQuestion,
  Layers,
  Stethoscope,
} from 'lucide-react';
import coursesJson from '../../../content/courses/biomedical-courses.json';
import termsJson from '../../../content/terms/medical-english.json';
import { db } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import type { Course, Term } from '@/core/schemas/content';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { MathMarkdown } from './MathMarkdown';
import { CourseBooksSection } from './CourseBooksSection';
import { COURSE_CHAPTER_TITLES_EN, COURSE_LESSONS_EN } from './courseEnglish';

const COURSES = coursesJson as Course[];
const TERMS_MAP = new Map((termsJson as Term[]).map((t) => [t.id, t]));

export function CoursesPage() {
  const locale = useLocaleStore((state) => state.locale);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    const rows = await db.lessonProgress.where('completed').equals(1).toArray().catch(async () => {
      const all = await db.lessonProgress.toArray();
      return all.filter((r) => r.completed);
    });
    setCompletedIds(new Set(rows.map((r) => r.lessonId)));
  }, []);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  const toggleLessonComplete = async (courseId: string, lessonId: string) => {
    const isDone = completedIds.has(lessonId);
    await db.lessonProgress.put({
      lessonId,
      courseId,
      completed: !isDone,
      updatedAt: Date.now(),
    });
    await loadProgress();
  };

  const selectedCourse = COURSES.find((c) => c.id === selectedCourseId);
  const selectedLesson = selectedCourse?.chapters
    .flatMap((ch) => ch.lessons)
    .find((l) => l.id === selectedLessonId);

  if (selectedCourse && selectedLesson) {
    const isDone = completedIds.has(selectedLesson.id);
    const lessonEnglish = COURSE_LESSONS_EN[selectedLesson.id];
    const linkedTerms = selectedLesson.keyTermIds
      .map((id) => TERMS_MAP.get(id))
      .filter((t): t is Term => Boolean(t));

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedLessonId(null)}
          className="inline-flex min-h-touch items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          {locale === 'ar' ? (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{locale === 'en' ? selectedCourse.titleEn : selectedCourse.titleAr}</span>
        </button>

        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            {selectedCourse.reviewStatus === 'ai-draft' && (
              <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
            )}
            {isDone && <Badge variant="pulse">{ar.courses.completed}</Badge>}
          </div>

          <h1 className="text-xl font-bold text-ink">
            {locale === 'en' ? lessonEnglish?.title ?? selectedLesson.titleAr : selectedLesson.titleAr}
          </h1>

          {selectedLesson.objectives.length > 0 && (
            <div className="rounded-xl bg-surface-subtle p-3.5 space-y-1.5">
              <h2 className="text-xs font-bold text-pulse">{ar.courses.objectives}</h2>
              <ul className="list-disc space-y-1 ps-5 text-xs leading-relaxed text-ink">
                {(locale === 'en'
                  ? lessonEnglish?.objectives ?? selectedLesson.objectives
                  : selectedLesson.objectives
                ).map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <MathMarkdown
              markdown={locale === 'en' ? lessonEnglish?.body ?? selectedLesson.bodyMd : selectedLesson.bodyMd}
            />
          </div>

          {linkedTerms.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <h2 className="text-xs font-bold text-ink-muted">{ar.courses.keyTerms}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {linkedTerms.map((term) => (
                  <div
                    key={term.id}
                    className="rounded-xl border border-border bg-surface p-2.5 text-xs"
                  >
                    <p className="font-bold text-pulse">
                      {locale === 'en' ? <BdiLtr>{term.en}</BdiLtr> : term.ar}
                      {locale === 'ar' && <> — <BdiLtr className="text-clinical">{term.en}</BdiLtr></>}
                    </p>
                    <p className="mt-1 text-ink-muted">
                      {locale === 'en' ? term.exampleEn : term.definitionAr}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            {selectedLesson.deviceIds.map((devId) => (
              <Link
                key={devId}
                to={`/devices/${devId}`}
                className="inline-flex min-h-touch items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-pulse"
              >
                <Stethoscope className="h-4 w-4 text-pulse" aria-hidden="true" />
                <span>{ar.courses.deviceLabel} <BdiLtr>{devId}</BdiLtr></span>
              </Link>
            ))}
            {selectedLesson.deckIds.length > 0 && (
              <Link
                to="/flashcards"
                className="inline-flex min-h-touch items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-pulse"
              >
                <Layers className="h-4 w-4 text-pulse" aria-hidden="true" />
                <span>{ar.courses.lessonCards}</span>
              </Link>
            )}
            {selectedLesson.questionSetIds.map((topic) => (
              <Link
                key={topic}
                to={`/questionbank?topic=${encodeURIComponent(topic)}`}
                className="inline-flex min-h-touch items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-pulse"
              >
                <FileQuestion className="h-4 w-4 text-clinical" aria-hidden="true" />
                <span>{ar.courses.lessonQuiz}</span>
              </Link>
            ))}
          </div>

          <Button
            variant={isDone ? 'secondary' : 'primary'}
            className="w-full"
            onClick={() => void toggleLessonComplete(selectedCourse.id, selectedLesson.id)}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{isDone ? ar.courses.undoComplete : ar.courses.markComplete}</span>
          </Button>
        </Card>
      </div>
    );
  }

  if (selectedCourse) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedCourseId(null)}
          className="inline-flex min-h-touch items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          {locale === 'ar' ? (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{ar.nav.courses}</span>
        </button>

        <header className="space-y-1">
          <h1 className="text-xl font-bold text-ink">
            {locale === 'en' ? selectedCourse.titleEn : selectedCourse.titleAr}
          </h1>
          {locale === 'ar' && (
            <p className="text-xs text-clinical">
              <BdiLtr>{selectedCourse.titleEn}</BdiLtr>
            </p>
          )}
        </header>

        <CourseBooksSection courseId={selectedCourse.id} />

        {selectedCourse.chapters.map((chapter) => (
          <Card key={chapter.id} className="space-y-3">
            <h2 className="text-sm font-bold text-ink">
              {locale === 'en' ? COURSE_CHAPTER_TITLES_EN[chapter.id] ?? chapter.titleAr : chapter.titleAr}
            </h2>
            <div className="space-y-2">
              {chapter.lessons.map((lesson) => {
                const done = completedIds.has(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className="flex min-h-touch w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-3 text-start text-sm text-ink hover:border-pulse"
                  >
                    <span className="font-medium">
                      {locale === 'en'
                        ? COURSE_LESSONS_EN[lesson.id]?.title ?? lesson.titleAr
                        : lesson.titleAr}
                    </span>
                    {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-pulse" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.nav.courses}</h1>
        <p className="text-sm text-ink-muted">{ar.courses.intro}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {COURSES.map((course) => {
          const allLessons = course.chapters.flatMap((ch) => ch.lessons);
          const doneCount = allLessons.filter((l) => completedIds.has(l.id)).length;
          const pct = allLessons.length > 0 ? Math.round((doneCount / allLessons.length) * 100) : 0;

          return (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedCourseId(course.id)}
              className="rounded-2xl border border-border bg-surface-elevated p-4 text-start space-y-2.5 hover:border-pulse/60"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 shrink-0 text-pulse" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-ink">
                    {locale === 'en' ? course.titleEn : course.titleAr}
                  </h2>
                </div>
                <Badge variant={pct === 100 ? 'pulse' : 'neutral'}>
                  {doneCount}/{allLessons.length}
                </Badge>
              </div>
              <p className="text-xs text-clinical">
                <BdiLtr>{course.titleEn}</BdiLtr>
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div className="h-full bg-pulse" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
