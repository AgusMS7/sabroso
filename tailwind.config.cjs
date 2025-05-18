const { transform } = require('typescript');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // Activar modo oscuro basado en clase
  theme: {
    extend: {
      fontFamily: {
        'sans': ['Montserrat', 'sans-serif'],
        'display': ['Bebas Neue', 'sans-serif'],
      },
      colors: {
        'sabroso': {
          50: '#fff8eb',
          100: '#ffecc6',
          200: '#ffd88a',
          300: '#ffc14d',
          400: '#ffaa24',
          500: '#f59e0b', // Color principal
          600: '#e27b06',
          700: '#c25e09',
          800: '#9a4a0e',
          900: '#7c3c10',
          950: '#431c06',
        }
      },
      minHeight: {
        600: '600px',
      },
      maxWidth: {
        120: '120px',
        100: '100px',
      },
      animation: {
        loadinGradient: 'loadinGradient 10s infinite',
        'pulse-slow': 'pulse 3s infinite',
        'bounce-slow': 'bounce 3s infinite',
      },
      keyframes: {
        loadinGradient: {
          '0%': {
            'background-color': '#171717',
            'color': '#fafafa',
          },
          '25%': {
            'background-color': '#737373',
            'color': '#404040',
          },
          '50%': {
            'background-color': '#fafafa',
            'color': '#171717',
          },
          '75%': {
            'background-color': '#737373',
            'color': '#404040',
          },
          '100%': {
            'background-color': '#171717',
            'color': '#fafafa',
          },
        },
      },
    },
  },
  darkMode: 'class',
  plugins: [require('@tailwindcss/forms')],
};
