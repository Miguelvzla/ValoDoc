/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0A0D14',
          900: '#141924',
          800: '#1E2533',
          700: '#2E3749',
          600: '#4A5468',
          500: '#6B7485',
          400: '#8B95A8',
          300: '#B8BFCC',
          200: '#D7DCE4',
          100: '#EDEFF3',
          50: '#F5F6F9',
        },
        paper: {
          DEFAULT: '#FAF9F5',
          elevated: '#FFFFFF',
          dark: '#0C0E13',
          'dark-elevated': '#161A21',
        },
        /* VALO brand red — oficial corporativo */
        accent: {
          950: '#4A0710',
          900: '#6B0A17',
          800: '#9A0F21',
          700: '#CE162E', /* VALO Red — PANTONE aprox. */
          600: '#DE2B40',
          500: '#E84B5E',
          400: '#EE7382',
          300: '#F39CA7',
          200: '#F8C5CB',
          100: '#FCE3E7',
          50: '#FEF1F3',
        },
        /* VALO corporate gray (wordmark) */
        brand: {
          gray: '#727274',
        },
        /* Semáforo — diferenciado del brand red para evitar confusión */
        status: {
          pending: '#991B1B', /* wine — distinto del VALO red brand */
          'pending-soft': '#FEE2E2',
          review: '#D69E2E',
          'review-soft': '#FEF3C7',
          approved: '#2F855A',
          'approved-soft': '#D1FAE5',
          obsolete: '#718096',
          'obsolete-soft': '#E2E8F0',
        },
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Geist"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display': ['48px', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'h1': ['32px', { lineHeight: '1.2', letterSpacing: '-0.015em' }],
        'h2': ['24px', { lineHeight: '1.3', letterSpacing: '-0.01em' }],
        'h3': ['18px', { lineHeight: '1.4' }],
        'body': ['15px', { lineHeight: '1.6' }],
        'sm': ['13px', { lineHeight: '1.5' }],
        'xs': ['11px', { lineHeight: '1.4', letterSpacing: '0.04em' }],
      },
      spacing: {
        '18': '72px',
        '30': '120px',
      },
      borderRadius: {
        'sm': '4px',
        DEFAULT: '6px',
        'md': '6px',
        'lg': '8px',
      },
      boxShadow: {
        'sm': '0 1px 2px rgba(10, 13, 20, 0.04)',
        DEFAULT: '0 2px 8px rgba(10, 13, 20, 0.06), 0 1px 2px rgba(10, 13, 20, 0.04)',
        'lg': '0 8px 24px rgba(10, 13, 20, 0.08), 0 2px 4px rgba(10, 13, 20, 0.04)',
      },
      transitionTimingFunction: {
        'standard': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'exit': 'cubic-bezier(0.4, 0, 1, 1)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-up': 'slide-up 320ms cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}
