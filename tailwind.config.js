/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: { DEFAULT: '#0F766E', deep: '#0B3B37', rail: '#13544E', ribbon: '#072B28', bright: '#14B8A6' },
        mint: { DEFAULT: '#CCFBF1', soft: '#E6F4F1', hover: '#EEF5F4', text: '#D5F5EF' },
        accent: '#5EEAD4',
        blue: { DEFAULT: '#0369A1', soft: '#EAF4FB', sky: '#7DD3FC' },
        page: '#F4F8F8',
        line: { DEFAULT: '#E3EBF0', soft: '#EEF2F5' },
        ink: { DEFAULT: '#0F1F2E', 2: '#334452', muted: '#5B6B7A' },
        field: '#F1F5F8',
        thead: '#F6F9FB',
        amber: { DEFAULT: '#B45309', soft: '#FDF6EC' },
        red: { DEFAULT: '#B91C1C', soft: '#FDECEC' },
        green: { DEFAULT: '#15803D', soft: '#E8F6EE' },
        violet: { DEFAULT: '#6B46C1', soft: '#F1ECFB' },
        slate: { DEFAULT: '#475569' },
        gold: '#C9A227',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'sans-serif'],
      },
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        slide: { from: { transform: 'translateX(40px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,31,46,.05)',
        lift: '0 12px 30px rgba(15,31,46,.10)',
        phone: '0 20px 50px rgba(15,31,46,.22)',
      },
    },
  },
  plugins: [],
};
