/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Instrument Sans Variable"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Instrument Sans Variable"', 'sans-serif'],
        pen: ['"Reenie Beanie"', 'cursive'],
      },
      colors: {
        ink: { DEFAULT: '#121d1a', 2: '#2c3a36' },
        muted: '#626f69',
        paper: '#eff1ec',
        line: '#d6dbd3',
        accent: '#e09612',
        good: { DEFAULT: '#1b6b4f', soft: '#e3f1eb' },
        alarm: { DEFAULT: '#bd3c24', soft: '#fbeae6' },
      },
      borderRadius: { card: '18px', inner: '14px' },
    },
  },
}
