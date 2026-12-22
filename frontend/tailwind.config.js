/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Familjen Grotesk Variable"', 'system-ui', 'sans-serif'],
        pen: ['"Reenie Beanie"', 'cursive'],
      },
      colors: {
        ink: { DEFAULT: '#1e2a5e', soft: '#48537f' },
        line: '#dfe2ea',
        // One small square of colour per role. Nothing else is coloured.
        role: {
          slate: '#8d97b5',
          amber: '#f2b705',
          pink: '#f27a9b',
          blue: '#4aa8e0',
          green: '#5cb85c',
        },
      },
    },
  },
}
