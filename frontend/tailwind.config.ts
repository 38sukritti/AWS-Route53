import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aws: {
          navy: "#0f1b2a",
          header: "#161e2d",
          headerHover: "#232f3e",
          borderDark: "#414d5c",
          orange: "#ec7211",
          orangeHover: "#dd6b10",
          orangeActive: "#c85b0c",
          blue: "#0972d3",
          blueHover: "#0353a4",
          blueLight: "#f2f8fd",
          surface: "#f2f3f3",
          panel: "#ffffff",
          border: "#d5dbdb",
          borderStrong: "#879596",
          text: "#16191f",
          textSecondary: "#545b64",
          textMuted: "#687078",
          success: "#037f0c",
          successBg: "#f2f8f0",
          error: "#d91515",
          errorBg: "#fdf3f1",
          warning: "#8d6605",
          warningBg: "#fffaf0",
        },
      },
      fontFamily: {
        sans: ["'Amazon Ember'", "Inter", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "Roboto", "sans-serif"],
        mono: ["'JetBrains Mono'", "Consolas", "'Liberation Mono'", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
