import { useEffect, useState } from 'react';
import DOMPurify from 'dompurify';

export interface MathMarkdownProps {
  markdown: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function MathMarkdown({ markdown }: MathMarkdownProps) {
  const [html, setHtml] = useState<string>('');

  useEffect(() => {
    let active = true;
    async function render() {
      const katexModule = await import('katex');
      await import('katex/dist/katex.min.css');
      const katex = katexModule.default;

      const paragraphs = markdown.split(/\n{2,}/);
      const renderedParts = paragraphs.map((block) => {
        const trimmed = block.trim();
        if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) {
          const expr = trimmed.slice(2, -2).trim();
          const mathHtml = katex.renderToString(expr, {
            displayMode: true,
            throwOnError: false,
          });
          return `<div dir="ltr" class="my-3 overflow-x-auto py-1 text-center">${mathHtml}</div>`;
        }

        // Replace inline $...$ expressions while keeping text escaped
        const tokens = trimmed.split(/(\$[^$]+\$)/g);
        const inlineHtml = tokens
          .map((tok) => {
            if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
              const expr = tok.slice(1, -1);
              const rendered = katex.renderToString(expr, {
                displayMode: false,
                throwOnError: false,
              });
              return `<bdi dir="ltr">${rendered}</bdi>`;
            }
            const escaped = escapeHtml(tok);
            return escaped.replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-ink">$1</strong>');
          })
          .join('');

        return `<p class="mb-3 text-sm leading-relaxed text-ink">${inlineHtml}</p>`;
      });

      const safe = DOMPurify.sanitize(renderedParts.join(''), {
        USE_PROFILES: { html: true, mathMl: true, svg: true },
      });
      if (active) setHtml(safe);
    }

    void render();
    return () => {
      active = false;
    };
  }, [markdown]);

  if (!html) {
    return <p className="text-sm leading-relaxed text-ink-muted whitespace-pre-line">{markdown}</p>;
  }

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
