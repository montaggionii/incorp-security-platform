import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      colors: {
        ink: '#0B1220',
        panel: '#111827',
        steel: '#334155',
        brand: {
          navy: '#09004F',
          navy2: '#12006D',
          gold: '#D7B648',
          gold2: '#F3D36B',
          white: '#FFFFFF',
          panel: '#111521'
        },
        signal: '#22C55E',
        caution: '#F59E0B',
        danger: '#EF4444',
        cyanline: '#38BDF8'
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.12)'
      }
    }
  },
  plugins: []
} satisfies Config;
