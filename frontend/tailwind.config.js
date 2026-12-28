import animate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"] },
      colors: {
        // "leaf" es el color principal (antes verde) y "orange" el acento.
        leaf: { DEFAULT: "#7a1c0c", soft: "#fdeee8", line: "#f2d6cb", muted: "#82584b" },
        orange: { DEFAULT: "#ff5a26", dark: "#b8320a", soft: "#ffe1d6" },
      },
    },
  },
  plugins: [animate],
}
