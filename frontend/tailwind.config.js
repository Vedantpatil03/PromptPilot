/** @type {import('tailwindcss').Config} */

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],

  darkMode: "class",

  theme: {
    extend: {
      colors: {
        primary: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          200: "#C7D2FE",
          300: "#A5B4FC",
          400: "#818CF8",
          500: "#6366F1",
          600: "#4F46E5",
          700: "#4338CA",
          800: "#3730A3",
          900: "#312E81",
          950: "#1E1B4B",
        },

        secondary: {
          400: "#A78BFA",
          500: "#8B5CF6",
          600: "#7C3AED",
        },

        background: "rgb(var(--color-background) / <alpha-value>)",

        surface: "rgb(var(--color-surface) / <alpha-value>)",

        "surface-hover":
          "rgb(var(--color-surface-hover) / <alpha-value>)",

        border: "rgb(var(--color-border) / <alpha-value>)",

        foreground:
          "rgb(var(--color-foreground) / <alpha-value>)",

        muted: "rgb(var(--color-muted) / <alpha-value>)",

        success: "#22C55E",
        warning: "#F59E0B",
        danger: "#EF4444",
        info: "#3B82F6",
      },

      fontFamily: {
        sans: [
          "Inter",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
      },

      borderRadius: {
        "4xl": "2rem",
      },

      boxShadow: {
        card: "0 4px 20px rgba(0, 0, 0, 0.08)",
        glow: "0 0 25px rgba(99, 102, 241, 0.20)",
      },

      keyframes: {
        fadeIn: {
          "0%": {
            opacity: "0",
          },
          "100%": {
            opacity: "1",
          },
        },

        slideUp: {
          "0%": {
            opacity: "0",
            transform: "translateY(10px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
      },

      animation: {
        "fade-in": "fadeIn 0.3s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
      },
    },
  },

  plugins: [],
};