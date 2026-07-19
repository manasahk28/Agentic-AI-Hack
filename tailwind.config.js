/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontend/index.html",
    "./frontend/src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#F8F7FF',
        'bg-surface': '#EEF2FF',
        'bg-elevated': '#FFFFFF',
        'text-primary': '#1E1B4B',
        'text-secondary': '#4338CA',
        'text-muted': '#6366F1',
        'border': '#C7D2FE',
        'accent-primary': '#6366F1',
        'accent-secondary': '#7C3AED',
        'accent-tertiary': '#EC4899',
        'accent-blue': '#3B82F6',
        'accent-purple': '#7C3AED',
        'accent-cyan': '#06B6D4',
        'accent-emerald': '#10B981',
        'accent-orange': '#F59E0B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      animation: {
        'slide-in-up': 'slideInUp 0.4s ease-out',
        'glow': 'glow 2s ease-in-out infinite',
      },
      keyframes: {
        slideInUp: {
          '0%': {
            opacity: '0',
            transform: 'translateY(20px)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        glow: {
          '0%, 100%': {
            'box-shadow': '0 0 20px rgba(99, 102, 241, 0.15)',
          },
          '50%': {
            'box-shadow': '0 0 40px rgba(99, 102, 241, 0.25)',
          },
        },
      },
      boxShadow: {
        'soft': '0 1px 3px rgba(99, 102, 241, 0.1)',
        'md-custom': '0 4px 12px rgba(99, 102, 241, 0.12)',
        'lg-custom': '0 12px 32px rgba(99, 102, 241, 0.15)',
        'xl-custom': '0 20px 50px rgba(99, 102, 241, 0.18)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1.25rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
}
