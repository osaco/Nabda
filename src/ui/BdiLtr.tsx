import type { ReactNode } from 'react';

export interface BdiLtrProps {
  children: ReactNode;
  className?: string;
}

export function BdiLtr({ children, className = '' }: BdiLtrProps) {
  return (
    <bdi dir="ltr" className={`inline-block font-sans ${className}`}>
      {children}
    </bdi>
  );
}
