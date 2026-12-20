import { useState } from 'react';
import { useLiteModeStore } from '@/core/litemode/store';
import type { Device } from '@/core/schemas/content';
import { BdiLtr } from '@/ui/BdiLtr';
import { Card } from '@/ui/Card';

export interface BlockDiagramSvgProps {
  diagram: Device['blockDiagram'];
}

export function BlockDiagramSvg({ diagram }: BlockDiagramSvgProps) {
  const liteMode = useLiteModeStore((s) => s.liteMode);
  const [selectedId, setSelectedId] = useState<string | null>(diagram.nodes[0]?.id ?? null);

  if (diagram.nodes.length === 0) {
    return (
      <Card>
        <p className="text-sm text-ink-muted">المخطط الكتلي قيد الإعداد لهذا الجهاز.</p>
      </Card>
    );
  }

  const colWidth = 170;
  const rowHeight = 96;
  const nodeW = 148;
  const nodeH = 56;
  const cols = 2;

  const positions = new Map<string, { x: number; y: number }>();
  diagram.nodes.forEach((node, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    positions.set(node.id, {
      x: 16 + col * colWidth,
      y: 16 + row * rowHeight,
    });
  });

  const rows = Math.ceil(diagram.nodes.length / cols);
  const svgW = 16 * 2 + cols * colWidth - (colWidth - nodeW);
  const svgH = 16 * 2 + rows * rowHeight - (rowHeight - nodeH);
  const selected = diagram.nodes.find((n) => n.id === selectedId) ?? diagram.nodes[0];

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-muted">
        اضغط على أي كتلة في المخطط لعرض وظيفتها الهندسية وتفاصيلها.
      </p>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface p-3">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label="المخطط الكتلي التفاعلي للجهاز"
          className="mx-auto block w-full max-w-md h-auto"
        >
          <defs>
            <marker
              id="nabda-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#2DD4BF" />
            </marker>
          </defs>

          {diagram.edges.map((edge, idx) => {
            const from = positions.get(edge.from);
            const to = positions.get(edge.to);
            if (!from || !to) return null;
            const x1 = from.x + nodeW / 2;
            const y1 = from.y + nodeH / 2;
            const x2 = to.x + nodeW / 2;
            const y2 = to.y + nodeH / 2;
            const isConnected = selectedId === edge.from || selectedId === edge.to;

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isConnected ? '#2DD4BF' : '#38BDF8'}
                  strokeOpacity={isConnected ? 0.95 : 0.45}
                  strokeWidth={isConnected ? 2.4 : 1.5}
                  strokeDasharray={!liteMode && isConnected ? '6 4' : undefined}
                  markerEnd="url(#nabda-arrow)"
                />
              </g>
            );
          })}

          {diagram.nodes.map((node) => {
            const pos = positions.get(node.id)!;
            const active = node.id === selected?.id;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={node.labelAr}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                className="cursor-pointer"
              >
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={nodeW}
                  height={nodeH}
                  rx={12}
                  fill={active ? '#113A3D' : '#0D1721'}
                  stroke={active ? '#2DD4BF' : '#22374A'}
                  strokeWidth={active ? 2.2 : 1.2}
                />
                <text
                  x={pos.x + nodeW / 2}
                  y={pos.y + 23}
                  textAnchor="middle"
                  fill="#EEF5FA"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {node.labelAr}
                </text>
                <text
                  x={pos.x + nodeW / 2}
                  y={pos.y + 41}
                  textAnchor="middle"
                  fill="#98AEC0"
                  fontSize="8.5"
                >
                  {node.labelEn}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selected && (
        <Card className="border-pulse/40 bg-pulse-soft/20 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">{selected.labelAr}</h3>
            <span className="text-xs text-clinical">
              <BdiLtr>{selected.labelEn}</BdiLtr>
            </span>
          </div>
          <p className="text-sm leading-relaxed text-ink">{selected.info}</p>
        </Card>
      )}
    </div>
  );
}
