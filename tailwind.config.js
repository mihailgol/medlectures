/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          DEFAULT: '#1B1B1B',
          surface: '#242424',
          card: '#2A2A2A',
          border: '#383838',
          hover: '#333333'
        },
        orange: {
          DEFAULT: '#F05A0A',
          cta: '#C84600',
          hover: '#B83E00',
          light: '#FFF0EA',
          dark: '#B83E00'
        },
        canvas: '#E9E7E4',
        surface: {
          light: '#FFFFFF',
          muted: '#F6F5F3',
          border: '#DDD9D4'
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'Consolas', 'monospace'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif']
      },
      borderRadius: {
        'hero': '28px',
        'card': '24px',
        'subcard': '22px',
        'item': '16px',
        'btn': '14px',
        'badge': '8px',
        'pill': '999px'
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(0, 0, 0, 0.08)',
        'medium': '0 6px 20px rgba(0, 0, 0, 0.06)',
        'float': '0 10px 30px rgba(0, 0, 0, 0.1)'
      }
    },
  },
  plugins: [],
}
