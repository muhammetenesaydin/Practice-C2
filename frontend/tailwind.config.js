/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Newsreader', 'Georgia', 'serif'],
        sans: ['DM Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        theatre: '#0D0E10',
        booth: '#141518',
        card: '#1B1C20',
        ink: '#ECEAE4',
        stone: '#94918A',
        cue: '#E2B35A',
        correct: '#5EC28B',
        blocked: '#E06C65',
      },
    },
  },
  plugins: [],
}
