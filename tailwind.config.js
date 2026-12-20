/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F7F5F0',
        coral: {
          DEFAULT: '#FF704F',
          dark: '#E55A3A',
          soft: '#FFF0EB',
          border: '#FFD5C9',
        },
        steel: {
          DEFAULT: '#477FAF',
          dark: '#386795',
          soft: '#EDF3F9',
          border: '#C7DAEB',
        },
        charcoal: {
          DEFAULT: '#1F2328',
          soft: '#3D434B',
          muted: '#6B7280',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,35,40,0.04), 0 8px 24px -12px rgba(31,35,40,0.12)',
        lift: '0 2px 4px rgba(31,35,40,0.05), 0 16px 40px -16px rgba(31,35,40,0.2)',
      },
    },
  },
  plugins: [],
};
