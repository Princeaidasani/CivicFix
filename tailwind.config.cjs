/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ['./client/index.html', './client/src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "rgb(30 41 59)",
        input: "rgb(30 41 59)",
        ring: "rgb(59 130 246)",
        background: "rgb(2 6 23)",
        foreground: "rgb(241 245 249)",
        primary: {
          DEFAULT: "rgb(59 130 246)",
          foreground: "rgb(30 41 59)",
        },
        secondary: {
          DEFAULT: "rgb(30 41 59)",
          foreground: "rgb(241 245 249)",
        },
        destructive: {
          DEFAULT: "rgb(153 27 27)",
          foreground: "rgb(241 245 249)",
        },
        muted: {
          DEFAULT: "rgb(30 41 59)",
          foreground: "rgb(148 163 184)",
        },
        accent: {
          DEFAULT: "rgb(30 41 59)",
          foreground: "rgb(241 245 249)",
        },
        popover: {
          DEFAULT: "rgb(2 6 23)",
          foreground: "rgb(241 245 249)",
        },
        card: {
          DEFAULT: "rgb(2 6 23)",
          foreground: "rgb(241 245 249)",
        },
      },
      borderColor: {
        border: "rgb(30 41 59)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
