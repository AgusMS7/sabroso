const { transform } = require('typescript');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // Activar modo oscuro basado en clase
  theme: {
    extend: {
      fontFamily: {
        'sans': ['Inter', 'Open Sans', 'sans-serif'],
        'display': ['Playfair Display', 'serif'],
      },
      colors: {
        // Nueva Paleta "CyberChic Eatery"
        'dark-primary': '#10141D',         // Fondo principal oscuro
        'dark-surface': '#1A202C',        // Fondo de superficies oscuras (cards, etc.)
        'text-dark-primary': '#E2E8F0',    // Texto principal sobre oscuro
        'text-dark-secondary': '#A0AEC0', // Texto secundario sobre oscuro
        'accent-cyan': {
          DEFAULT: '#00E0FF',
          hover: '#00B8D4' // Un tono ligeramente más oscuro para hover
        },
        'accent-magenta': {
          DEFAULT: '#D400FF',
          hover: '#A700CC' // Un tono ligeramente más oscuro para hover
        },
        'neutral-light-bg': '#F7FAFC',   // Fondo claro (para modo claro o contraste)
        'border-dark-subtle': '#3E4C5F', // Bordes sutiles
      },
      spacing: {
        'container-x': '1.5rem',
        'container-y': '2rem',
      },
      borderRadius: {
        'card': '1rem',
      },
      boxShadow: {
        'card': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'card-dark': '0 10px 15px -3px rgba(0, 224, 255, 0.07), 0 4px 6px -4px rgba(0, 224, 255, 0.05)' // Sombra sutil con tinte cian para tema oscuro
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
            'background-color': '#10141D', // dark-primary
            'color': '#E2E8F0', // text-dark-primary
          },
          '25%': {
            'background-color': '#1A202C', // dark-surface
            'color': '#A0AEC0', // text-dark-secondary
          },
          '50%': {
            'background-color': '#00E0FF', // accent-cyan
            'color': '#10141D',
          },
          '75%': {
            'background-color': '#1A202C', // dark-surface
            'color': '#A0AEC0', // text-dark-secondary
          },
          '100%': {
            'background-color': '#10141D', // dark-primary
            'color': '#E2E8F0', // text-dark-primary
          },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms')
  ],
};
