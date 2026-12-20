import { useEffect, useState } from 'react';
import { db } from '@/core/db';
import type { OcclusionMask } from './OcclusionEditor';

export interface OcclusionViewerProps {
  imageId: string;
  masks: OcclusionMask[];
  revealed: boolean;
}

export function OcclusionViewer({ imageId, masks, revealed }: OcclusionViewerProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void db.media.get(imageId).then((row) => {
      if (active) setImageUrl(row?.dataUrl ?? null);
    });
    return () => {
      active = false;
    };
  }, [imageId]);

  if (!imageUrl) {
    return (
      <div className="rounded-xl border border-border bg-surface-subtle p-6 text-center text-xs text-ink-muted">
        الصورة غير متوفرة محلياً ({imageId})
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative w-full overflow-hidden rounded-xl border border-border bg-surface">
        <img src={imageUrl} alt="" className="block w-full h-auto" />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full pointer-events-none"
        >
          {masks.map((m, idx) => (
            <g key={m.id}>
              <rect
                x={m.x * 100}
                y={m.y * 100}
                width={m.w * 100}
                height={m.h * 100}
                fill={revealed ? 'rgba(45, 212, 191, 0.2)' : 'rgb(13, 23, 33)'}
                stroke={revealed ? '#2DD4BF' : '#38BDF8'}
                strokeWidth="0.9"
              />
              {!revealed && (
                <text
                  x={(m.x + m.w / 2) * 100}
                  y={(m.y + m.h / 2) * 100}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#38BDF8"
                  fontSize="4.5"
                  fontWeight="bold"
                >
                  ? {idx + 1}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>

      {revealed && (
        <ul className="space-y-1.5 rounded-xl bg-surface-subtle p-3 text-sm">
          {masks.map((m, idx) => (
            <li key={m.id} className="flex items-center gap-2 text-ink">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-pulse-soft text-xs font-bold text-pulse">
                {idx + 1}
              </span>
              <span>{m.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
