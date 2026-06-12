/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        'ctrl-bg': '#0b1120',
        'ctrl-panel': '#111a2e',
        'ctrl-card': '#17233d',
        'ctrl-border': '#243252',
        'ctrl-accent': '#3b82f6',
        'ctrl-accent-glow': 'rgba(59, 130, 246, 0.4)',
        'ctrl-success': '#10b981',
        'ctrl-warning': '#f97316',
        'ctrl-danger': '#ef4444',
        'ctrl-info': '#06b6d4',
        'ctrl-muted': '#64748b',
        'ctrl-text': '#e2e8f0',
        'ctrl-text-dim': '#94a3b8',
      },
      fontFamily: {
        'mono': ['JetBrains Mono', 'Consolas', 'monospace'],
        'tech': ['Orbitron', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'blink': 'blink 1.2s step-end infinite',
        'scan': 'scan 3s linear infinite',
        'shake': 'shake 0.5s ease-in-out',
        'slide-down': 'slideDown 0.4s ease-out',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.25' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-3px)' },
          '40%, 80%': { transform: 'translateX(3px)' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-30px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      boxShadow: {
        'glow-blue': '0 0 16px rgba(59, 130, 246, 0.35)',
        'glow-red': '0 0 16px rgba(239, 68, 68, 0.4)',
        'glow-orange': '0 0 14px rgba(249, 115, 22, 0.35)',
        'glow-green': '0 0 14px rgba(16, 185, 129, 0.35)',
        'inner-inset': 'inset 0 2px 4px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
};
