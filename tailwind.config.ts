import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        "headline-lg": ["var(--font-inter)", "Inter", "sans-serif"],
        "headline-md": ["var(--font-inter)", "Inter", "sans-serif"],
        "body-lg": ["var(--font-inter)", "Inter", "sans-serif"],
        "body-md": ["var(--font-inter)", "Inter", "sans-serif"],
        "body-sm": ["var(--font-inter)", "Inter", "sans-serif"],
        "label-bold": ["var(--font-inter)", "Inter", "sans-serif"],
        "mono-label": ["var(--font-inter)", "Inter", "sans-serif"],
      },
      colors: {
        background: "#f8f9fa",
        foreground: "#191c1d",
        primary: "#002046",
        "on-primary": "#ffffff",
        "primary-container": "#1b365d",
        "on-primary-container": "#87a0cd",
        "primary-fixed": "#d6e3ff",
        "primary-fixed-dim": "#aec7f7",
        "on-primary-fixed": "#001b3d",
        "on-primary-fixed-variant": "#2e476f",

        secondary: "#5f5e5e",
        "on-secondary": "#ffffff",
        "secondary-container": "#e4e2e1",
        "on-secondary-container": "#656464",
        "secondary-fixed": "#e4e2e1",
        "secondary-fixed-dim": "#c8c6c6",
        "on-secondary-fixed": "#1b1c1c",

        tertiary: "#2b1f00",
        "on-tertiary": "#ffffff",
        "tertiary-container": "#453300",
        "on-tertiary-container": "#c69800",
        "tertiary-fixed": "#ffdf99",
        "tertiary-fixed-dim": "#f6bf22",
        "on-tertiary-fixed": "#251a00",
        "on-tertiary-fixed-variant": "#5a4300",

        surface: "#f8f9fa",
        "on-surface": "#191c1d",
        "on-surface-variant": "#44474e",
        "surface-bright": "#f8f9fa",
        "surface-dim": "#d9dadb",
        "surface-variant": "#e1e3e4",
        "surface-tint": "#465f88",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#f3f4f5",
        "surface-container": "#edeeef",
        "surface-container-high": "#e7e8e9",
        "surface-container-highest": "#e1e3e4",

        "inverse-surface": "#2e3132",
        "inverse-on-surface": "#f0f1f2",
        "inverse-primary": "#aec7f7",

        outline: "#74777f",
        "outline-variant": "#c4c6cf",

        error: "#ba1a1a",
        "on-error": "#ffffff",
        "error-container": "#ffdad6",
        "on-error-container": "#93000a",
      },
      spacing: {
        "max-width": "1440px",
        "stack-md": "16px",
        "container-padding": "24px",
        gutter: "16px",
        unit: "4px",
        "stack-sm": "8px",
        "stack-lg": "32px",
      },
      borderRadius: {
        DEFAULT: "0.125rem",
        lg: "0.25rem",
        xl: "0.5rem",
        full: "0.75rem",
      },
    },
  },
  plugins: [],
};
export default config;
