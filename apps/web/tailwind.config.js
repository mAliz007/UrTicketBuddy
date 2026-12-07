import plugin from "tailwindcss/plugin";

/**
 * "Box Office" design system tokens.
 * Warm uncoated paper + dense black ink + one signal colour (stamp vermilion).
 * Theme-switching RGB variables live in src/index.css.
 */
const rgbVar = (name) => `rgb(var(${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Fixed seat semantics (AGENTS.md §7), print-tuned tones.
        seat: {
          available: "#1F9D55",
          held: "#F2B705",
          sold: "#D7263D",
          disabled: "#A8A194",
        },
        // Stamp vermilion scale (500 pairs with ink text at 6.4:1 AA; 600+ supports white text).
        brand: {
          50: "#FFF2EC",
          100: "#FFE0D2",
          200: "#FFBFA5",
          300: "#FF9A73",
          400: "#FF7342",
          500: "#FF4F14",
          600: "#C93508",
          700: "#A62B06",
          800: "#832308",
          900: "#5E1A07",
          950: "#360D02",
        },
        // Warm print status palette.
        red: {
          400: "#F0606F",
          500: "#D7263D",
          600: "#B81D32",
          700: "#93172A",
        },
        emerald: {
          400: "#3FBF78",
          500: "#1F9D55",
          600: "#177F44",
        },
        amber: {
          400: "#F7C93B",
          500: "#E0A800",
          600: "#B88900",
        },
        surface: {
          DEFAULT: rgbVar("--color-surface"),
          elevated: rgbVar("--color-surface-elevated"),
          muted: rgbVar("--color-surface-muted"),
        },
        content: {
          DEFAULT: rgbVar("--color-content"),
          muted: rgbVar("--color-content-muted"),
        },
        border: {
          DEFAULT: rgbVar("--color-border"),
          strong: rgbVar("--color-border-strong"),
        },
        // Theme-aware accent for text/links on surfaces (AA in both themes).
        accent: {
          DEFAULT: rgbVar("--color-accent"),
          fill: "#FF4F14",
          ink: "#17150F",
        },
        // Always-dark ink block (live strip, footer, hero ticket, toasts, tooltips).
        ink: {
          DEFAULT: "#17150F",
          soft: "#24211B",
          line: "#3A362E",
        },
        paper: {
          DEFAULT: "#F3EFE6",
          dim: "#B9B1A1",
        },
      },
      fontFamily: {
        sans: [
          "Archivo",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        display: ["Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      spacing: {
        18: "4.5rem",
        88: "22rem",
      },
      // Crisp, printed ticket corners — no soft app bubbles.
      borderRadius: {
        sm: "2px",
        DEFAULT: "3px",
        md: "4px",
        lg: "5px",
        xl: "6px",
        "2xl": "8px",
        "3xl": "12px",
      },
      boxShadow: {
        sm: "0 1px 0 rgb(23 21 15 / 0.06)",
        DEFAULT: "0 1px 2px rgb(23 21 15 / 0.08)",
        md: "0 6px 16px -8px rgb(23 21 15 / 0.25)",
        lg: "0 18px 40px -20px rgb(23 21 15 / 0.45)",
        xl: "0 28px 60px -28px rgb(23 21 15 / 0.55)",
        lip: "0 2px 0 0 #17150F",
        "lip-dark": "0 2px 0 0 #7A2406",
      },
      letterSpacing: {
        tightest: "-0.045em",
        label: "0.12em",
      },
      keyframes: {
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.25" },
        },
        sweep: {
          from: { transform: "translateX(-120%) skewX(-18deg)" },
          to: { transform: "translateX(320%) skewX(-18deg)" },
        },
      },
      animation: {
        marquee: "marquee 40s linear infinite",
        "fade-up": "fade-up 420ms cubic-bezier(.2,.7,.2,1) both",
        blink: "blink 1.4s steps(2, start) infinite",
        sweep: "sweep 3.2s ease-in-out infinite",
      },
    },
  },
  plugins: [
    plugin(({ addUtilities }) => {
      addUtilities({
        ".font-expanded": { "font-stretch": "125%" },
        ".font-semi-expanded": { "font-stretch": "112%" },
        ".font-condensed": { "font-stretch": "75%" },
      });
    }),
  ],
};
