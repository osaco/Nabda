import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileText, Plus } from 'lucide-react';
import { db, type StoredBook } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { formatBytes } from '@/core/storage';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { OPEN_BOOKS } from './openBooks';

interface CourseBooksSectionProps {
  courseId: string;
}

export function CourseBooksSection({ courseId }: CourseBooksSectionProps) {
  const locale = useLocaleStore((state) => state.locale);
  const inputRef = useRef<HTMLInputElement>(null);
  const [books, setBooks] = useState<StoredBook[]>([]);
  const [error, setError] = useState<string | null>(null);
  const openBooks = OPEN_BOOKS.filter((book) => book.courseIds.includes(courseId));

  const loadBooks = useCallback(async () => {
    const rows = await db.books.where('courseId').equals(courseId).toArray();
    setBooks(rows.sort((a, b) => b.importedAt - a.importedAt));
  }, [courseId]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  async function importPdf(file?: File) {
    if (!file) return;
    setError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError(locale === 'ar' ? 'اختر ملف PDF صالحاً.' : 'Choose a valid PDF file.');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError(locale === 'ar' ? 'حجم الكتاب أكبر من الحد المسموح (100 MB).' : 'The book is larger than the 100 MB limit.');
      return;
    }

    const title = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
    const row: StoredBook = {
      id: crypto.randomUUID(),
      courseId,
      title,
      fileName: file.name,
      file,
      sizeBytes: file.size,
      importedAt: Date.now(),
    };
    await db.books.put(row);
    await loadBooks();
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{ar.courses.books}</h2>
        <Button variant="secondary" onClick={() => inputRef.current?.click()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{ar.books.addLocal}</span>
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label={ar.books.addLocal}
          onChange={(event) => void importPdf(event.currentTarget.files?.[0])}
        />
      </div>
      <p className="text-xs text-ink-muted">{ar.books.importHelp}</p>
      {error && <p role="alert" className="text-xs font-medium text-alarm-high">{error}</p>}

      {openBooks.map((book) => (
        <div key={book.id} className="rounded-xl border border-border bg-surface p-3.5">
          <div className="flex items-start gap-2">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-pulse" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <h3 className="text-sm font-bold text-ink">{book.title}</h3>
              <p className="text-xs text-ink-muted">{book.author} · {book.year}</p>
              <p className="text-xs leading-relaxed text-ink-muted">
                {locale === 'ar' ? book.descriptionAr : book.description}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="pulse">{book.license}</Badge>
                <span className="text-[11px] text-ink-muted">
                  {locale === 'ar' ? 'حجم PDF' : 'PDF size'}: <bdi dir="ltr">{book.downloadSize}</bdi>
                </span>
                <a
                  href={book.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-touch items-center gap-1 text-xs font-bold text-clinical"
                >
                  {ar.books.source}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      ))}

      {books.length === 0 ? (
        <p className="rounded-xl bg-surface-subtle p-3 text-xs text-ink-muted">
          {locale === 'ar' ? 'لا توجد كتب محفوظة لهذا المساق بعد.' : 'No books saved for this course yet.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {books.map((book) => (
            <li key={book.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{book.title}</p>
                <p className="text-xs text-ink-muted">
                  {book.fileName} · {formatBytes(book.sizeBytes)}
                </p>
              </div>
              <Link
                to={`/courses/books/${book.id}`}
                className="inline-flex min-h-touch shrink-0 items-center rounded-lg bg-pulse px-3 text-xs font-bold text-surface"
              >
                {ar.books.open}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
