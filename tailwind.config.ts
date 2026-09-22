import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#071b2f", navy: "#0b2847", green: "#27d07d", mint: "#dff9ec", cloud: "#f5f7f8" }, boxShadow: { lift: "0 20px 50px -28px rgba(7, 27, 47, 0.35)" } } },
  plugins: [],
} satisfies Config;
