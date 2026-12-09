import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#0B2039", navy: "#0B2039", green: "#10B981", mint: "#dff9ec", cloud: "#f5f7f8" }, boxShadow: { lift: "0 20px 50px -28px rgba(11, 32, 57, 0.35)" } } },
  plugins: [],
} satisfies Config;
