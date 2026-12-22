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
        // One paper colour per role, like the copies of a multipart form.
        paper: {
          grey: '#d3daea',
          canary: '#ffdf6b',
          pink: '#ffb8c8',
          blue: '#a9d6f5',
          green: '#b4e2a8',
        },
      },
    },
  },
}
