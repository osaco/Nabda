import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-pulse text-surface font-bold hover:bg-pulse-strong active:opacity-90 border border-transparent',
  secondary:
    'bg-surface-elevated text-ink font-medium hover:bg-surface-subtle border border-border',
  ghost: 'bg-transparent text-ink hover:bg-surface-subtle border border-transparent',
  danger: 'bg-alarm-high text-surface font-bold hover:opacity-90 border border-transparent',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm leading-tight disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
