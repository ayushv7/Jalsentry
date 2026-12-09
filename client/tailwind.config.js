/** @type {import('tailwindcss').Config} */
const token = (name) => `var(--color-${name})`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        page: token('bg'),
        surface: {
          DEFAULT: token('surface'),
          muted: token('surface-muted'),
        },
        border: {
          DEFAULT: token('border'),
          strong: token('border-strong'),
        },
        fg: token('text'),
        'on-accent': token('on-accent'),
        muted: token('text-muted'),
        primary: {
          DEFAULT: token('primary'),
          hover: token('primary-hover'),
          subtle: token('primary-subtle'),
        },
        success: {
          DEFAULT: token('success'),
          subtle: token('success-subtle'),
        },
        warning: {
          DEFAULT: token('warning'),
          subtle: token('warning-subtle'),
        },
        danger: {
          DEFAULT: token('danger'),
          hover: token('danger-hover'),
          subtle: token('danger-subtle'),
        },
        risk: {
          critical: token('risk-critical'),
          'critical-subtle': token('risk-critical-subtle'),
          high: token('risk-high'),
          'high-subtle': token('risk-high-subtle'),
          medium: token('risk-medium'),
          'medium-subtle': token('risk-medium-subtle'),
          low: token('risk-low'),
          'low-subtle': token('risk-low-subtle'),
        },
      },
      borderColor: {
        DEFAULT: token('border'),
      },
      boxShadow: {
        xs: '0 1px 2px rgba(16,24,40,0.05)',
        overlay: 'var(--shadow-overlay)',
      },
      fontFamily: {
        heading: ['"Bricolage Grotesque"', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Azeret Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
