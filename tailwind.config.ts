import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#141414",
        paper: "#f7f3ea",
        accent: "#0ea5a4",
        sunset: "#f59e0b"
      },
      boxShadow: {
        card: "0 20px 50px rgba(20, 20, 20, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
