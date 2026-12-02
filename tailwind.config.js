/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        spendx: {
          black: '#08070D',
          plum: '#160D29',
          royal: '#7029D9',
          violet: '#A855F7',
          gold: '#D6AD60',
          champagne: '#F4D58D',
          muted: '#A5A0B2',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'neon-purple': '0 0 30px -5px rgba(112, 41, 217, 0.45)',
        'neon-gold': '0 0 28px -6px rgba(214, 173, 96, 0.4)',
        'glass-dark': '0 18px 50px -15px rgba(0, 0, 0, 0.75)',
        'glass-light': '0 16px 40px -14px rgba(112, 41, 217, 0.14)',
      },
    },
  },
  plugins: [],
};
