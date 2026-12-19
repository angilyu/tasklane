/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: { 50: '#fff1f0', 100: '#fde3e1', 200: '#fbc6c2', 400: '#f58a85', 500: '#f06a6a', 600: '#e0565a', 700: '#c4434a' },
        ink: { DEFAULT: '#1e1f21', 2: '#3b3c3e', muted: '#6d6e6f', faint: '#9ca0a3' },
        line: { DEFAULT: '#e7e5e4', strong: '#cfcbcb', soft: '#f1efee' },
        canvas: { DEFAULT: '#ffffff', subtle: '#f9f8f8', hover: '#f5f3f3' },
        side: { DEFAULT: '#252628', hover: '#323336', active: '#3d3e41', text: '#f5f4f3', muted: '#a2a0a2', line: '#3a3b3d' },
        brand: { blue: '#4573d2', 'blue-dark': '#3a62b6', green: '#58a182' },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Inter', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
      fontSize: { '2xs': ['11px', '16px'], xs: ['12px', '18px'], sm: ['14px', '20px'] },
      boxShadow: {
        pop: '0 0 0 1px rgba(30,31,33,.06), 0 6px 18px rgba(30,31,33,.14)',
        pane: '-6px 0 24px rgba(30,31,33,.12)',
        card: '0 1px 2px rgba(30,31,33,.08), 0 0 0 1px rgba(30,31,33,.06)',
        'card-hover': '0 2px 8px rgba(30,31,33,.14), 0 0 0 1px rgba(30,31,33,.1)',
      },
      keyframes: {
        'slide-in': { from: { transform: 'translateX(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': { from: { transform: 'scale(.96)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        'check-pop': { '0%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.25)' }, '100%': { transform: 'scale(1)' } },
      },
      animation: {
        'slide-in': 'slide-in .18s ease-out',
        'fade-in': 'fade-in .15s ease-out',
        'pop-in': 'pop-in .14s ease-out',
        'check-pop': 'check-pop .3s ease-out',
      },
    },
  },
  plugins: [],
};
