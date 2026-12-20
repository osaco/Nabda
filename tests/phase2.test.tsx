import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { db } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { CoursesPage } from '@/features/courses/CoursesPage';
import { DeviceDetailPage } from '@/features/devices/DeviceDetailPage';
import { DevicesPage } from '@/features/devices/DevicesPage';
import { QuestionBankPage } from '@/features/questionbank/QuestionBankPage';

describe('Phase 2 Integration — Devices, Question Bank & Courses', () => {
  beforeEach(async () => {
    await db.topicAccuracy.clear();
    await db.lessonProgress.clear();
    await db.decks.clear();
    await db.cards.clear();
  });

  it('renders Device Library grouped by departments and opens Patient Monitor with disclaimer & block diagram', () => {
    render(
      <MemoryRouter initialEntries={['/devices']}>
        <Routes>
          <Route path="/devices" element={<DevicesPage />} />
          <Route path="/devices/:deviceId" element={<DeviceDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(ar.legal.educationalDisclaimer)).toBeInTheDocument();
    expect(screen.getByText('شاشة مراقبة المريض')).toBeInTheDocument();
    expect(screen.getByText('جهاز الكي الجراحي الكهربائي')).toBeInTheDocument();

    fireEvent.click(screen.getByText('شاشة مراقبة المريض'));
    expect(screen.getByText(ar.legal.educationalDisclaimer)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'المخطط الكتلي' }));
    expect(screen.getByRole('img', { name: 'المخطط الكتلي التفاعلي للجهاز' })).toBeInTheDocument();
  });

  it('shows option rationales on MCQ, tracks weak topics, and pushes missed questions to SRS', async () => {
    render(
      <MemoryRouter initialEntries={['/questionbank']}>
        <QuestionBankPage />
      </MemoryRouter>,
    );

    // Pick a wrong option on the first MCQ
    fireEvent.click(screen.getByText('تغذية مجس SpO2 بالتيار المستمر'));
    expect(await screen.findByText(/خطأ: مجس SpO2 يعمل بدائرة بصرية/)).toBeInTheDocument();

    await waitFor(async () => {
      const rows = await db.topicAccuracy.toArray();
      expect(rows.length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: /إضافة السؤال للبطاقات/ }));
    await waitFor(async () => {
      expect(await db.cards.count()).toBe(1);
    });
  });

  it('opens a course lesson and persists completion progress in IndexedDB', async () => {
    render(
      <MemoryRouter initialEntries={['/courses']}>
        <CoursesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('الأجهزة الطبية 1'));
    fireEvent.click(screen.getByText('بنية شاشة مراقبة المريض وسلسلة الإشارة الحيوية'));

    const completeBtn = await screen.findByRole('button', { name: /تحديد الدرس كمكتمل/ });
    fireEvent.click(completeBtn);

    await waitFor(async () => {
      const row = await db.lessonProgress.get('les-pm-intro');
      expect(row?.completed).toBe(true);
    });
  });
});
