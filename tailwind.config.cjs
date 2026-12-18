// NOTE: colour scale names are historical. `navy` = brand BLUE, `gold` = brand GREEN.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f6fd', 100: '#dbe8fa', 200: '#bcd4f5', 300: '#8fb6ee', 400: '#5d93e2',
          500: '#3374cf', 600: '#215cb5', 700: '#1a4a94', 800: '#14397a', 900: '#0c2a5c', 950: '#071a3c',
        },
        gold: {
          50: '#ecfdf3', 100: '#d1fadf', 200: '#a6f4c5', 300: '#6ce9a6', 400: '#32d583',
          500: '#12b76a', 600: '#027a48', 700: '#05603a', 800: '#054f31', 900: '#044029',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(12,42,92,.06), 0 8px 24px -8px rgba(12,42,92,.12)',
        lift: '0 2px 4px rgba(12,42,92,.08), 0 16px 32px -12px rgba(12,42,92,.22)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        slideIn: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
      },
      animation: { fadeUp: 'fadeUp .5s ease both', slideIn: 'slideIn .25s ease both' },
    },
  },
  plugins: [],
};
