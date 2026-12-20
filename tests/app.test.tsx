import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AppRouter } from '@/app/Router';
import { ar } from '@/core/i18n/ar';
import { useLiteModeStore } from '@/core/litemode/store';

describe('Nabda App Shell', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '#/';
    useLiteModeStore.setState({
      liteMode: true,
      hasSeenLiteExplainer: false,
      theme: 'dark',
    });
  });

  it('shows the first-run Lite Mode explainer dialog and dismisses it', () => {
    render(<AppRouter />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(ar.liteExplainer.title)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: ar.liteExplainer.keepOn }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useLiteModeStore.getState().liteMode).toBe(true);
  });

  it('renders Attributions page with Tajawal OFL font entry', () => {
    useLiteModeStore.setState({ hasSeenLiteExplainer: true });
    window.location.hash = '#/attributions';
    render(<AppRouter />);
    expect(screen.getByText(ar.attributions.title)).toBeInTheDocument();
    expect(screen.getByText(/Tajawal/i)).toBeInTheDocument();
    expect(screen.getByText('OFL')).toBeInTheDocument();
  });

  it('shows mandatory educational disclaimer on Device Library and Virtual Lab routes', async () => {
    useLiteModeStore.setState({ hasSeenLiteExplainer: true });
    window.location.hash = '#/lab';
    render(<AppRouter />);
    expect(await screen.findByText(ar.legal.educationalDisclaimer)).toBeInTheDocument();
  });
});
