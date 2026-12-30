/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#090B16',
        surface: '#151A2E',
        'surface-elevated': '#1D2440',
        primary: '#7C5CFC',
        'primary-hover': '#6A46F5',
        secondary: '#00C2FF',
        gold: '#F5C451',
        success: '#22C55E',
        danger: '#EF4444',
        text: '#F8FAFC',
        muted: '#94A3B8',
      },
      fontFamily: {
        display: ['"Cinzel"', '"Space Grotesk"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0, 0, 0, 0.35)',
        gold: '0 0 28px rgba(245, 196, 81, 0.25)',
        primary: '0 0 28px rgba(124, 92, 252, 0.32)',
        cyan: '0 0 24px rgba(0, 194, 255, 0.22)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
      },
    },
  },
  plugins: [],
};
