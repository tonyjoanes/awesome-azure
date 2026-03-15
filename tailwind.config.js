/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        terminal: '#0a0a0f',
        'terminal-surface': '#12121a',
        'terminal-border': '#1e1e2e',
        'green-neon': '#00ff9f',
        'amber-warn': '#ffb800',
        'red-error': '#ff4444',
        'blue-info': '#4da6ff',
        'text-dim': '#6b7280',
        'text-muted': '#9ca3af',
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', '"Fira Code"', 'monospace'],
      },
      animation: {
        blink: 'blink 1s step-end infinite',
        'fade-in': 'fadeIn 0.4s ease-in forwards',
      },
      keyframes: {
        blink: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0' } },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
