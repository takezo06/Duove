/** @type {import('tailwindcss').Config} */
// The app's own Tailwind setup (frontend/tailwind.config.js), so the copied components look identical
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};
