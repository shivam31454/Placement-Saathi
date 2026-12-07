/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // IDE semantic design tokens
        canvas: 'rgb(var(--ide-canvas) / <alpha-value>)',
        panel: 'rgb(var(--ide-panel) / <alpha-value>)',
        'panel-2': 'rgb(var(--ide-panel2) / <alpha-value>)',
        line: 'rgb(var(--ide-line) / <alpha-value>)',
        ink: 'rgb(var(--ide-ink) / <alpha-value>)',
        muted: 'rgb(var(--ide-muted) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--ide-accent) / <alpha-value>)',
          ink: 'rgb(var(--ide-accent-ink) / <alpha-value>)',
          soft: 'var(--ide-accent-soft)',
        },
        good: {
          DEFAULT: 'rgb(var(--ide-good) / <alpha-value>)',
          soft: 'var(--ide-good-soft)',
        },
        warn: {
          DEFAULT: 'rgb(var(--ide-warn) / <alpha-value>)',
          soft: 'var(--ide-warn-soft)',
        },
        bad: {
          DEFAULT: 'rgb(var(--ide-bad) / <alpha-value>)',
          soft: 'var(--ide-bad-soft)',
        },
        info: {
          DEFAULT: 'rgb(var(--ide-info) / <alpha-value>)',
          soft: 'var(--ide-info-soft)',
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        window: 'var(--win-shadow)',
      },
      maxWidth: {
        content: '1160px',
        reading: '68ch',
      },
    },
  },
  plugins: [],
};
