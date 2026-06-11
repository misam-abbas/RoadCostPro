/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#dce6ff',
          200: '#b9ceff',
          300: '#84aaff',
          400: '#4d80ff',
          500: '#1a56ff',
          600: '#0035f5',
          700: '#0029d1',
          800: '#0023a8',
          900: '#001f8a',
          950: '#000e4f',
        },
        slate: {
          850: '#172033',
          950: '#080d1a',
        }
      },
      fontFamily: {
        display: ['Barlow Condensed', 'sans-serif'],
        sans: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
