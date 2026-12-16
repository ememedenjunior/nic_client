/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Public Sans"', "Inter", "system-ui", "sans-serif"],
      },
      // Portal design tokens (values live in index.css so dark mode can swap them)
      colors: {
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        sunken: "rgb(var(--c-sunken) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        brand: {
          DEFAULT: "rgb(var(--c-brand) / <alpha-value>)",
          strong: "rgb(var(--c-brand-strong) / <alpha-value>)",
          soft: "rgb(var(--c-brand-soft) / <alpha-value>)",
        },
        ok: { DEFAULT: "rgb(var(--c-ok) / <alpha-value>)", soft: "rgb(var(--c-ok-soft) / <alpha-value>)" },
        warn: { DEFAULT: "rgb(var(--c-warn) / <alpha-value>)", soft: "rgb(var(--c-warn-soft) / <alpha-value>)" },
        bad: { DEFAULT: "rgb(var(--c-bad) / <alpha-value>)", soft: "rgb(var(--c-bad-soft) / <alpha-value>)" },
        info: { DEFAULT: "rgb(var(--c-info) / <alpha-value>)", soft: "rgb(var(--c-info-soft) / <alpha-value>)" },
      },
      boxShadow: {
        pop: "0 12px 32px -8px rgb(var(--c-shadow) / 0.28)",
      },
    },
  },
  plugins: [],
};
