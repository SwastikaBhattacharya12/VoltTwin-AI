import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#00D68F',
          light: '#00FF87',
          dark: '#00A86B',
        },
        secondary: {
          DEFAULT: '#00B4D8',
          light: '#48CAE4',
          dark: '#0096C7',
        },
        background: '#0A0A0F',
        card: '#12121A',
        border: '#1E1E2E',
        muted: '#1A1A2E',
        'muted-foreground': '#6B7280',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        glow: 'glow 2s ease-in-out infinite alternate',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
        shimmer: 'shimmer 2s linear infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0,214,143,0.2), 0 0 10px rgba(0,214,143,0.1)' },
          '100%': { boxShadow: '0 0 20px rgba(0,214,143,0.4), 0 0 40px rgba(0,214,143,0.2)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-primary': 'linear-gradient(135deg, #00D68F, #00B4D8)',
        'gradient-dark': 'linear-gradient(135deg, #12121A, #1A1A2E)',
      },
      boxShadow: {
        glow: '0 0 20px rgba(0,214,143,0.3)',
        'glow-lg': '0 0 40px rgba(0,214,143,0.4)',
        'glow-cyan': '0 0 20px rgba(0,180,216,0.3)',
        card: '0 4px 24px rgba(0,0,0,0.4)',
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
