import type { ReactNode } from 'react';

export type BadgeVariant = 'pulse' | 'clinical' | 'draft' | 'alarm' | 'neutral';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  pulse: 'bg-pulse-soft text-pulse-strong border-pulse/30',
  clinical: 'bg-clinical/15 text-clinical border-clinical/30',
  draft: 'bg-alarm-medium/15 text-alarm-medium border-alarm-medium/30',
  alarm: 'bg-alarm-high/15 text-alarm-high border-alarm-high/30',
  neutral: 'bg-surface-subtle text-ink-muted border-border',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
