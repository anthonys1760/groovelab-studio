import type { Config } from "tailwindcss";
import { studioTheme } from "./src/tailwind.tokens";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: studioTheme,
  },
  plugins: [],
} satisfies Config;
