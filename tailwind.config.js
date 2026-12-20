/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Tajawal', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        surface: {
          DEFAULT: 'rgb(var(--color-surface) / <alpha-value>)',
          elevated: 'rgb(var(--color-surface-elevated) / <alpha-value>)',
          subtle: 'rgb(var(--color-surface-subtle) / <alpha-value>)',
          alt: 'rgb(var(--color-surface-subtle) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--color-ink) / <alpha-value>)',
          muted: 'rgb(var(--color-ink-muted) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--color-border) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'rgb(var(--color-border) / <alpha-value>)',
        },
        pulse: {
          DEFAULT: 'rgb(var(--color-pulse) / <alpha-value>)',
          strong: 'rgb(var(--color-pulse-strong) / <alpha-value>)',
          soft: 'rgb(var(--color-pulse-soft) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--color-pulse) / <alpha-value>)',
        },
        clinical: {
          DEFAULT: 'rgb(var(--color-clinical) / <alpha-value>)',
        },
        info: {
          DEFAULT: 'rgb(var(--color-clinical) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'rgb(var(--color-success) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--color-alarm-medium) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--color-alarm-high) / <alpha-value>)',
        },
        alarm: {
          high: 'rgb(var(--color-alarm-high) / <alpha-value>)',
          medium: 'rgb(var(--color-alarm-medium) / <alpha-value>)',
          low: 'rgb(var(--color-alarm-low) / <alpha-value>)',
        },
      },
      minHeight: {
        touch: '48px',
      },
      minWidth: {
        touch: '48px',
      },
    },
  },
  plugins: [],
};
