import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Highlighter, Pencil, StickyNote, Trash2 } from 'lucide-react';
import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { db, type BookAnnotation, type StoredBook } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

GlobalWorkerOptions.workerSrc = workerUrl;

type Tool = 'pen' | 'highlight';
type Point = { x: number; y: number };

export function BookReaderPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const locale = useLocaleStore((state) => state.locale);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const [book, setBook] = useState<StoredBook | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState({ width: 612, height: 792 });
  const [annotations, setAnnotations] = useState<BookAnnotation[]>([]);
  const [tool, setTool] = useState<Tool>('pen');
  const [drawing, setDrawing] = useState<Point[]>([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function openBook() {
      if (!bookId) return;
      try {
        const row = await db.books.get(bookId);
        if (!row) throw new Error('book-not-found');
        const data = new Uint8Array(await row.file.arrayBuffer());
        const document = await getDocument({ data }).promise;
        if (cancelled) {
          await document.destroy();
          return;
        }
        setBook(row);
        setPdf(document);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void openBook();
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  useEffect(() => {
    let cancelled = false;
    async function renderPage() {
      if (!pdf || !canvasRef.current) return;
      try {
        const page = await pdf.getPage(pageNumber);
        const base = page.getViewport({ scale: 1 });
        const maxWidth = Math.min(900, Math.max(280, window.innerWidth - 32));
        const scale = Math.min(1.5, maxWidth / base.width);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('canvas-unavailable');
        const outputScale = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        setPageSize({ width: viewport.width, height: viewport.height });
        await page.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
        }).promise;
        if (cancelled) return;
      } catch {
        if (!cancelled) setError(true);
      }
    }
    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdf, pageNumber]);

  useEffect(() => {
    let cancelled = false;
    async function loadMarks() {
      if (!bookId) return;
      const rows = await db.bookAnnotations.where('bookId').equals(bookId).toArray();
      if (!cancelled) setAnnotations(rows.filter((row) => row.pageNumber === pageNumber));
    }
    void loadMarks();
    return () => {
      cancelled = true;
    };
  }, [bookId, pageNumber]);

  useEffect(() => () => {
    if (pdf) void pdf.destroy();
  }, [pdf]);

  const pageNotes = useMemo(() => annotations.filter((item) => item.kind === 'note'), [annotations]);

  function pointFromEvent(event: React.PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  }

  function startDrawing(event: React.PointerEvent<SVGSVGElement>) {
    if (tool === 'pen' || tool === 'highlight') {
      event.currentTarget.setPointerCapture(event.pointerId);
      const point = pointFromEvent(event);
      setDrawing([point, point]);
    }
  }

  function moveDrawing(event: React.PointerEvent<SVGSVGElement>) {
    if (drawing.length === 0) return;
    const point = pointFromEvent(event);
    setDrawing((current) => {
      const first = current[0];
      if (!first) return current;
      return tool === 'pen' ? [...current, point] : [first, point];
    });
  }

  async function finishDrawing() {
    if (!bookId || drawing.length === 0) return;
    const first = drawing[0];
    const last = drawing[drawing.length - 1];
    if (!first || !last) {
      setDrawing([]);
      return;
    }
    if (tool === 'highlight' && Math.abs(first.x - last.x) + Math.abs(first.y - last.y) < 0.01) {
      setDrawing([]);
      return;
    }
    const mark: BookAnnotation = {
      id: crypto.randomUUID(),
      bookId,
      pageNumber,
      kind: tool,
      points: drawing.flatMap((point) => [point.x, point.y]),
      color: tool === 'pen' ? '#0f766e' : '#facc15',
      createdAt: Date.now(),
    };
    await db.bookAnnotations.put(mark);
    setAnnotations((current) => [...current, mark]);
    setDrawing([]);
  }

  async function saveNote() {
    if (!bookId || !noteDraft.trim()) return;
    const mark: BookAnnotation = {
      id: crypto.randomUUID(),
      bookId,
      pageNumber,
      kind: 'note',
      text: noteDraft.trim(),
      points: [0.94, 0.06 + pageNotes.length * 0.05],
      color: '#f59e0b',
      createdAt: Date.now(),
    };
    await db.bookAnnotations.put(mark);
    setAnnotations((current) => [...current, mark]);
    setNoteDraft('');
  }

  async function clearPageMarks() {
    await db.bookAnnotations.where('bookId').equals(bookId ?? '').filter((item) => item.pageNumber === pageNumber).delete();
    setAnnotations([]);
  }

  if (loading) {
    return <p role="status" className="py-10 text-center text-sm text-ink-muted">{ar.books.loading}</p>;
  }
  if (error || !book || !pdf) {
    return (
      <Card className="space-y-3 text-center">
        <p role="alert" className="text-sm text-alarm-high">{ar.books.error}</p>
        <Link to="/courses" className="inline-flex min-h-touch items-center text-sm font-bold text-pulse">
          {ar.nav.courses}
        </Link>
      </Card>
    );
  }

  const visibleDrawing = drawing.length > 0;
  const drawPoints = visibleDrawing ? drawing : [];
  const firstPoint = drawPoints[0];
  const lastPoint = drawPoints[drawPoints.length - 1];

  return (
    <div className="space-y-3">
      <header className="flex items-center gap-2">
        <Link to="/courses" className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg text-ink" aria-label={ar.nav.courses}>
          {locale === 'ar' ? <ArrowRight className="h-5 w-5" /> : <ArrowLeft className="h-5 w-5" />}
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-ink">{book.title}</h1>
          <p className="text-xs text-ink-muted">{ar.books.page} {pageNumber} / {pdf.numPages}</p>
        </div>
        <Badge variant="pulse">{locale === 'ar' ? 'محفوظ على الجهاز' : 'Saved on device'}</Badge>
      </header>

      <Card className="space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={tool === 'pen' ? 'primary' : 'secondary'} onClick={() => setTool('pen')}>
            <Pencil className="h-4 w-4" aria-hidden="true" /><span>{ar.books.pen}</span>
          </Button>
          <Button variant={tool === 'highlight' ? 'primary' : 'secondary'} onClick={() => setTool('highlight')}>
            <Highlighter className="h-4 w-4" aria-hidden="true" /><span>{ar.books.highlight}</span>
          </Button>
          <Button variant="secondary" onClick={() => setNoteDraft((current) => current || ' ')}>
            <StickyNote className="h-4 w-4" aria-hidden="true" /><span>{ar.books.note}</span>
          </Button>
          <Button variant="secondary" onClick={() => void clearPageMarks()}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /><span>{ar.books.erasePage}</span>
          </Button>
        </div>

        {noteDraft !== '' && (
          <div className="flex flex-wrap gap-2">
            <textarea
              value={noteDraft.trimStart()}
              onChange={(event) => setNoteDraft(event.currentTarget.value)}
              rows={2}
              placeholder={locale === 'ar' ? 'اكتب ملاحظة لهذه الصفحة…' : 'Write a note for this page…'}
              className="min-h-touch min-w-48 flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
            />
            <Button onClick={() => void saveNote()}>{ar.books.saveNote}</Button>
          </div>
        )}

        <div className="overflow-auto rounded-lg bg-white p-1">
          <div className="relative mx-auto w-fit max-w-full">
            <canvas ref={canvasRef} className="block max-w-full" aria-label={`${ar.books.page} ${pageNumber}`} />
            <svg
              ref={overlayRef}
              viewBox={`0 0 ${pageSize.width} ${pageSize.height}`}
              className={`absolute inset-0 h-full w-full ${tool === 'pen' || tool === 'highlight' ? 'touch-none' : 'pointer-events-none'}`}
              onPointerDown={startDrawing}
              onPointerMove={moveDrawing}
              onPointerUp={() => void finishDrawing()}
              role="img"
              aria-label={locale === 'ar' ? 'مساحة الرسم والتحديد' : 'Drawing and highlighting area'}
            >
              {annotations.map((item) => {
                const values = item.points ?? [];
                if (item.kind === 'highlight' && values.length >= 4) {
                  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = values;
                  const x = Math.min(x1, x2) * pageSize.width;
                  const y = Math.min(y1, y2) * pageSize.height;
                  const width = Math.abs(x2 - x1) * pageSize.width;
                  const height = Math.abs(y2 - y1) * pageSize.height;
                  return <rect key={item.id} x={x} y={y} width={width} height={height} fill={item.color} fillOpacity="0.35" />;
                }
                if (item.kind === 'pen' && values.length >= 4) {
                  const points = Array.from({ length: values.length / 2 }, (_, index) =>
                    `${(values[index * 2] ?? 0) * pageSize.width},${(values[index * 2 + 1] ?? 0) * pageSize.height}`,
                  ).join(' ');
                  return <polyline key={item.id} points={points} fill="none" stroke={item.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />;
                }
                if (item.kind === 'note') {
                  return <circle key={item.id} cx={(values[0] ?? 0.94) * pageSize.width} cy={(values[1] ?? 0.06) * pageSize.height} r="8" fill={item.color} />;
                }
                return null;
              })}
              {visibleDrawing && tool === 'pen' && (
                <polyline
                  points={drawPoints.map((point) => `${point.x * pageSize.width},${point.y * pageSize.height}`).join(' ')}
                  fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                />
              )}
              {visibleDrawing && tool === 'highlight' && firstPoint && lastPoint && (
                <rect
                  x={Math.min(firstPoint.x, lastPoint.x) * pageSize.width}
                  y={Math.min(firstPoint.y, lastPoint.y) * pageSize.height}
                  width={Math.abs(lastPoint.x - firstPoint.x) * pageSize.width}
                  height={Math.abs(lastPoint.y - firstPoint.y) * pageSize.height}
                  fill="#facc15" fillOpacity="0.35"
                />
              )}
            </svg>
          </div>
        </div>

        {pageNotes.length > 0 && (
          <ul className="space-y-1 rounded-xl bg-surface-subtle p-3 text-xs text-ink">
            {pageNotes.map((note) => <li key={note.id}>• {note.text}</li>)}
          </ul>
        )}

        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" disabled={pageNumber <= 1} onClick={() => setPageNumber((page) => Math.max(1, page - 1))}>
            {locale === 'ar' ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
            <span>{ar.books.previous}</span>
          </Button>
          <Button variant="secondary" disabled={pageNumber >= pdf.numPages} onClick={() => setPageNumber((page) => Math.min(pdf.numPages, page + 1))}>
            <span>{ar.books.next}</span>
            {locale === 'ar' ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </Card>
    </div>
  );
}
