import animate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"] },
      colors: {
        leaf: { DEFAULT: "#1d4d3a", soft: "#e6efe9", line: "#cfdcd4", muted: "#557064" },
        orange: { DEFAULT: "#f07a13", dark: "#a94c00", soft: "#ffe9d3" },
      },
    },
  },
  plugins: [animate],
}
