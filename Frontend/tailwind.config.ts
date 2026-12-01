import type { Config } from "tailwindcss";
import { colors } from "./src/theme/colors";

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors,
      borderColor: { DEFAULT: colors.line },
      // 6px for small items, 7px for controls, 10px for panels.
      borderRadius: { md: "6px", lg: "7px", xl: "10px" },
      fontFamily: {
        sans: ['"Geist Variable"', "system-ui", "sans-serif"],
      },
    },
  },
} satisfies Config;
