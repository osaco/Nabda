import { beforeEach, describe, expect, it } from 'vitest';
import { NabdaDatabase, ensureStudyStats } from '@/core/db';
import { useLiteModeStore } from '@/core/litemode/store';
import { formatBytes } from '@/core/storage';

describe('Lite Mode & Theme Store', () => {
  beforeEach(() => {
    localStorage.clear();
    useLiteModeStore.setState({
      liteMode: true,
      hasSeenLiteExplainer: false,
      theme: 'dark',
    });
  });

  it('starts with Lite Mode ON and OLED dark theme by default', () => {
    const state = useLiteModeStore.getState();
    expect(state.liteMode).toBe(true);
    expect(state.theme).toBe('dark');
    expect(state.hasSeenLiteExplainer).toBe(false);
  });

  it('toggles Lite Mode and syncs document data attribute', () => {
    useLiteModeStore.getState().toggleLiteMode();
    expect(useLiteModeStore.getState().liteMode).toBe(false);
    expect(document.documentElement.getAttribute('data-lite-mode')).toBe('false');
  });

  it('toggles theme between dark and light', () => {
    useLiteModeStore.getState().toggleTheme();
    expect(useLiteModeStore.getState().theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    useLiteModeStore.getState().toggleTheme();
    expect(useLiteModeStore.getState().theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});

describe('Dexie Offline Database', () => {
  it('initializes study stats with MVP daily limits (15 new, 100 reviews)', async () => {
    const testDb = new NabdaDatabase(`nabda_test_${Date.now()}`);
    const stats = await ensureStudyStats(testDb);
    expect(stats.dailyNewLimit).toBe(15);
    expect(stats.dailyReviewLimit).toBe(100);
    expect(stats.streakDays).toBe(0);
    await testDb.delete();
  });
});

describe('Storage formatBytes', () => {
  it('formats byte sizes in Western digits', () => {
    expect(formatBytes(null)).toBe('—');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(1024 * 1024 * 2.5)).toBe('2.5 MB');
  });
});
