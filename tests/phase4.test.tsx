import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useLiteModeStore } from '@/core/litemode/store';
import { CircuitsPage } from '@/features/circuits/CircuitsPage';
import { Explorer3DPage } from '@/features/explorer3d/Explorer3DPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';

describe('Phase 4 — 3D Explorer, Circuits & Arduino/ESP32 Projects', () => {
  it('defaults Explorer3D to 2D SVG fallback in Lite Mode with educational disclaimer', () => {
    useLiteModeStore.setState({ liteMode: true });
    render(
      <MemoryRouter>
        <Explorer3DPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByText('للأغراض التعليمية فقط — لا يُستخدم كمرجع للتشغيل السريري الفعلي'),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /مخطط ثنائي الأبعاد: جهاز تخطيط القلب/i })).toBeInTheDocument();
  });

  it('switches circuit topologies in CircuitsPage and updates Bode plot', () => {
    render(<CircuitsPage />);
    expect(screen.getByText('محاكي الدوائر الحيوية الخفيف')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /50 Hz/i }));
    expect(screen.getAllByText('50 Hz').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('50 Hz Notch Filter')).toBeInTheDocument();
  });

  it('renders Arduino and ESP32 biomedical projects with BOM and code', () => {
    render(<ProjectsPage />);
    expect(screen.getByText('مشاريع Arduino و ESP32 الطبية')).toBeInTheDocument();
    expect(screen.getByText(/const int PPG_PIN = A0;/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /مقياس حرارة طبي/i }));
    expect(screen.getByText(/const int NTC_PIN = 34;/)).toBeInTheDocument();
  });
});
