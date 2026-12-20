import type { ExplorerModel } from './models';
import { useLocaleStore } from '@/core/i18n/locale';

export function SvgFallback2D({
  model,
  selectedPartId,
  onSelectPart,
}: {
  model: ExplorerModel;
  selectedPartId: string;
  onSelectPart: (partId: string) => void;
}) {
  const locale = useLocaleStore((state) => state.locale);
  return (
    <div className="rounded-2xl border border-line bg-[#060D14] p-3">
      <svg
        viewBox="0 0 360 220"
        className="h-auto w-full"
        role="img"
        aria-label={locale === 'en' ? `2D diagram: ${model.nameEn}` : `مخطط ثنائي الأبعاد: ${model.nameAr}`}
      >
        {model.parts.map((part) => {
          const isSelected = part.id === selectedPartId;
          return (
            <g
              key={part.id}
              onClick={() => onSelectPart(part.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={locale === 'en' ? part.labelEn : part.labelAr}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart(part.id);
                }
              }}
            >
              <rect
                x={part.svgRect.x}
                y={part.svgRect.y}
                width={part.svgRect.w}
                height={part.svgRect.h}
                rx={10}
                fill={part.color}
                fillOpacity={isSelected ? 0.42 : 0.22}
                stroke={isSelected ? '#FFFFFF' : part.color}
                strokeWidth={isSelected ? 3 : 1.5}
              />
              <text
                x={part.svgRect.x + part.svgRect.w / 2}
                y={part.svgRect.y + part.svgRect.h / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#F8FAFC"
                fontSize="10"
                fontWeight="700"
              >
                {locale === 'en' ? part.labelEn : part.labelAr}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
