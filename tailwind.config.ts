import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B1020",        // near-black indigo, primary surface
        surface: "#11172B",    // raised panels
        line: "#222A45",       // hairline borders
        bolt: "#5B8CFF",       // electric accent (instant delivery)
        boltSoft: "#8FB0FF",
        mint: "#3DDC97",       // success / "delivered"
        muted: "#8A93AD"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"]
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(91,140,255,.25), 0 12px 40px -12px rgba(91,140,255,.45)"
      }
    }
  },
  plugins: []
};
export default config;
