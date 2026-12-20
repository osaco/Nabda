import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ar } from '@/core/i18n/ar';

export interface OcclusionMask {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface OcclusionEditorProps {
  imageUrl: string;
  masks: OcclusionMask[];
  onChange: (masks: OcclusionMask[]) => void;
}

export function OcclusionEditor({ imageUrl, masks, onChange }: OcclusionEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draftRect, setDraftRect] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    setDraftRect({ startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draftRect) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    setDraftRect((prev) => (prev ? { ...prev, curX: pt.x, curY: pt.y } : null));
  };

  const handlePointerUp = () => {
    if (!draftRect) return;
    const x = Math.min(draftRect.startX, draftRect.curX);
    const y = Math.min(draftRect.startY, draftRect.curY);
    const w = Math.abs(draftRect.curX - draftRect.startX);
    const h = Math.abs(draftRect.curY - draftRect.startY);
    setDraftRect(null);

    if (w < 0.03 || h < 0.03) return;
    const newMask: OcclusionMask = {
      id: `mask-${Date.now()}-${masks.length + 1}`,
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      w: Number(w.toFixed(4)),
      h: Number(h.toFixed(4)),
      label: `#${masks.length + 1}`,
    };
    onChange([...masks, newMask]);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-ink-muted">{ar.flashcards.occlusionHint}</p>

      <div
        ref={containerRef}
        className="relative w-full overflow-hidden rounded-xl border border-border bg-surface touch-none select-none"
      >
        <img src={imageUrl} alt="" className="block w-full h-auto pointer-events-none" />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="absolute inset-0 h-full w-full cursor-crosshair"
        >
          {masks.map((m, idx) => (
            <g key={m.id}>
              <rect
                x={m.x * 100}
                y={m.y * 100}
                width={m.w * 100}
                height={m.h * 100}
                fill="rgba(45, 212, 191, 0.35)"
                stroke="#2DD4BF"
                strokeWidth="0.8"
              />
              <text
                x={(m.x + m.w / 2) * 100}
                y={(m.y + m.h / 2) * 100}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                fontSize="4"
                fontWeight="bold"
              >
                {idx + 1}
              </text>
            </g>
          ))}
          {draftRect && (
            <rect
              x={Math.min(draftRect.startX, draftRect.curX) * 100}
              y={Math.min(draftRect.startY, draftRect.curY) * 100}
              width={Math.abs(draftRect.curX - draftRect.startX) * 100}
              height={Math.abs(draftRect.curY - draftRect.startY) * 100}
              fill="rgba(56, 189, 248, 0.3)"
              stroke="#38BDF8"
              strokeWidth="0.8"
              strokeDasharray="2 1"
            />
          )}
        </svg>
      </div>

      {masks.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-ink-muted">
            {ar.flashcards.occlusionMasksCount}: {masks.length}
          </p>
          {masks.map((m, idx) => (
            <div key={m.id} className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pulse-soft text-xs font-bold text-pulse">
                {idx + 1}
              </span>
              <input
                type="text"
                value={m.label}
                onChange={(e) =>
                  onChange(
                    masks.map((item) =>
                      item.id === m.id ? { ...item, label: e.target.value } : item,
                    ),
                  )
                }
                placeholder={ar.flashcards.occlusionLabelPlaceholder}
                className="min-h-touch flex-1 rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
              <button
                type="button"
                aria-label={ar.flashcards.deleteDeckBtn}
                onClick={() => onChange(masks.filter((item) => item.id !== m.id))}
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-border text-alarm-high hover:bg-alarm-high/10"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
