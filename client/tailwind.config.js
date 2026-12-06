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

        // Legacy palettes (keep until Step 4 migration completes)
        primary: {
          DEFAULT: '#6366f1',
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        secondary: {
          DEFAULT: '#ec4899',
          50: '#fdf2f8',
          100: '#fce7f3',
          200: '#fbcfe8',
          300: '#f9a8d4',
          400: '#f472b6',
          500: '#ec4899',
          600: '#db2777',
          700: '#be185d',
          800: '#9d174d',
          900: '#831843',
          950: '#500724',
        },
        dark: {
          bg: '#0f172a',
          card: '#1e293b',
          border: '#334155',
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
