/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'Fira Code'", "'Cascadia Code'", "monospace"],
        display: ["'Share Tech Mono'", "monospace"],
      },
      colors: {
        bg:    "#050810",
        panel: "#080d1a",
        border: "#0f1e3a",
        accent: "#00e5ff",
        green:  "#00ff9d",
        red:    "#ff3860",
        amber:  "#ffb300",
        muted:  "#2a3a5c",
        text:   "#c8d8f0",
      },
      animation: {
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "glow":       "glow 2s ease-in-out infinite alternate",
        "slide-in":   "slideIn 0.3s ease-out",
        "fade-in":    "fadeIn 0.4s ease-out",
      },
      keyframes: {
        glow: {
          "0%":   { textShadow: "0 0 4px #00e5ff" },
          "100%": { textShadow: "0 0 14px #00e5ff, 0 0 28px #00e5ff" },
        },
        slideIn: {
          from: { opacity: 0, transform: "translateY(-8px)" },
          to:   { opacity: 1, transform: "translateY(0)" },
        },
        fadeIn: {
          from: { opacity: 0 },
          to:   { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
}
