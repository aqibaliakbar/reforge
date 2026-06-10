import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        background: "#09090B",
        card: {
          DEFAULT: "#111214",
          foreground: "#FFFFFF",
        },
        border: "#202226",
        primary: {
          DEFAULT: "#E53935",
          hover: "#F44336",
          foreground: "#FFFFFF",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        foreground: "#FFFFFF",
        muted: {
          DEFAULT: "#1A1B1E",
          foreground: "#A1A1AA",
        },
        accent: {
          DEFAULT: "#1A1B1E",
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "#E53935",
          foreground: "#FFFFFF",
        },
        input: "#1A1B1E",
        ring: "#E53935",
        popover: {
          DEFAULT: "#111214",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#1A1B1E",
          foreground: "#A1A1AA",
        },
      },
      borderRadius: {
        lg: "10px",
        md: "8px",
        sm: "6px",
        xl: "14px",
        "2xl": "18px",
      },
      letterSpacing: {
        tight: "-0.02em",
      },
      boxShadow: {
        // Clean, enterprise — no colored halos
        card: "0 0 0 1px rgba(32,34,38,0.9), 0 2px 8px rgba(0,0,0,0.35)",
        "card-hover": "0 0 0 1px rgba(229,57,53,0.2), 0 4px 16px rgba(0,0,0,0.4)",
        // Subtle red glow — only on interactive focus
        glow: "0 0 0 1px rgba(229,57,53,0.3)",
        "glow-lg": "0 0 24px rgba(229,57,53,0.15)",
        // Elevated surface
        elevated: "0 1px 3px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.3)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        // Red is intentional but extremely low opacity
        "gradient-primary": "linear-gradient(135deg, #E53935 0%, #F44336 100%)",
        "gradient-card": "linear-gradient(160deg, rgba(255,255,255,0.02) 0%, transparent 60%)",
        // Subtle vignette for the page
        "gradient-vignette": "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.25s ease-out",
        "fade-in-up": "fade-in-up 0.35s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
