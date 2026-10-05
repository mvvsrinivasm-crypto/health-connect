/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Premium Healthcare Emerald & Palette */
        primary: {
          50:  '#E8F6EF',
          100: '#D8F1E6',
          200: '#A9D8C7',
          300: '#69C4A6',
          400: '#34D399',
          500: '#0F8A5F',
          600: '#0F8A5F',
          700: '#08704C',
          800: '#06573B',
          900: '#16302B',
        },
        teal: {
          DEFAULT: '#0F766E',
          50:  '#E6F5F3',
          100: '#CCEDE8',
          600: '#0F766E',
          700: '#0D645D',
        },
        navy: {
          DEFAULT: '#102A43',
          soft: '#243B53',
          card: '#102A43',
        },
        pagebg: '#F3F8F6',
        surface: {
          DEFAULT: '#FFFFFF',
          soft: '#F8FCFA',
        },
        hcborder: {
          DEFAULT: '#D8E8E2',
          hover: '#A9D8C7',
          active: '#0F8A5F',
        },
        hctext: {
          DEFAULT: '#16302B',
          secondary: '#526B65',
          muted: '#7A918B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        'xl':  '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'card':   '0 8px 24px rgba(16, 42, 67, 0.08)',
        'card-hover': '0 12px 30px rgba(16, 42, 67, 0.12)',
      },
      minHeight: {
        'touch': '44px',
      },
      minWidth: {
        'touch': '44px',
      },
      keyframes: {
        pageFadeSlide: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        routeProgress: {
          '0%': { width: '0%', opacity: '1' },
          '60%': { width: '75%', opacity: '1' },
          '100%': { width: '100%', opacity: '0' },
        },
      },
      animation: {
        'page-enter': 'pageFadeSlide 320ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'route-progress': 'routeProgress 450ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}

