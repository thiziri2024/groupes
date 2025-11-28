/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        salmon: {
          50: '#fff5f3',
          100: '#ffe8e3',
          200: '#ffd5cc',
          300: '#ffb8a5',
          400: '#ff8c6f',
          500: '#ff6b4a',   // main salmon
          600: '#f2431f',
          700: '#cc2e13',
          800: '#a02614',
          900: '#822316',
        },
      },
    },
  },
  plugins: [],
};
