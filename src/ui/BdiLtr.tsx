import type { ReactNode } from 'react';

export interface BdiLtrProps {
  children: ReactNode;
  className?: string;
  lang?: string;
}

export function BdiLtr({ children, className = '', lang = 'en' }: BdiLtrProps) {
  return (
    <bdi dir="ltr" lang={lang} className={`inline-block font-sans ${className}`}>
      {children}
    </bdi>
  );
}
