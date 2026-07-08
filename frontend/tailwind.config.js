/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Signature "civic teal" identity — trustworthy, environmental, not templated startup-purple
        ink:      '#0B2B26',
        teal:     { DEFAULT: '#0F6B5C', dark: '#0B4F44', light: '#E8F3F0' },
        clay:     '#C6672B',
        sand:     '#F6F3EC',
        risk: {
          low: '#3F9142',
          medium: '#D6A93B',
          high: '#D6672B',
          critical: '#B33A3A'
        }
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        sans: ['"Inter"', 'sans-serif']
      },
      borderRadius: { xl2: '1.25rem' }
    }
  },
  plugins: []
};
