/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        aquifer: {
          950: '#030712',
          900: '#070e1b',
          850: '#0a1426',
          800: '#0f1f38',
          700: '#152c4e',
          600: '#1e3d6b',
        },
        mineral: {
          50: '#f0fdff',
          100: '#ccfbf1',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6', // Deep emerald teal
          cyan: '#00f2fe',
        },
        copper: {
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          patina: '#2dd4bf',
        },
        biohazard: {
          500: '#ff0055',
          600: '#e11d48',
          900: '#4c0519',
        }
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        heading: ['"Bricolage Grotesque"', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Azeret Mono"', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ripple': 'ripple 2s linear infinite',
        'shimmer': 'shimmer 2.5s ease-in-out infinite',
      },
      keyframes: {
        ripple: {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        shimmer: {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}
