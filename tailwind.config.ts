import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1.5rem",
        lg: "2rem",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "Plus Jakarta Sans", "sans-serif"],
        jakarta: ["var(--font-jakarta)", "Plus Jakarta Sans", "sans-serif"],
        nunito: ["var(--font-nunito)", "Nunito", "sans-serif"],
        display: ["var(--font-display)", "Playfair Display", "Georgia", "serif"],
        serif: ["var(--font-display)", "Playfair Display", "Georgia", "serif"],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        /* Holographic pastel palette — pengganti palet lama */
        holo: {
          lavender: "#E0C3FC",
          sky: "#8EC5FC",
          rose: "#FBC2EB",
          mint: "#A6FFCB",
          pearl: "#FAFAFD",
          mist: "#F4F2FA",
          violet: "#8B7CF6",
          ink: "#1E1B2E",
          slate: "#6B6682",
        },
        /* Alias legacy `cartoon-*` → dipetakan ke palet holografik
           agar seluruh komponen lama otomatis berubah nuansa */
        cartoon: {
          cream: "#FAFAFD",
          coral: "#A88CF5",
          teal: "#8EC5FC",
          yellow: "#FBC2EB",
          purple: "#9B7BF0",
          mint: "#E8E4FB",
          peach: "#F4F2FA",
          lavender: "#EFEAFB",
          sky: "#E7F0FD",
          dark: "#1E1B2E",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        /* Holo shadows — soft iridescent violet glow */
        holo: "0 10px 30px -12px rgba(150, 130, 235, 0.28)",
        "holo-sm": "0 6px 18px -8px rgba(150, 130, 235, 0.24)",
        "holo-lg": "0 24px 60px -24px rgba(150, 130, 235, 0.34)",
        "holo-btn": "0 8px 24px rgba(180, 150, 255, 0.35)",
        /* Alias legacy `cartoon*` → holografik */
        cartoon: "0 10px 30px -12px rgba(150, 130, 235, 0.28)",
        "cartoon-sm": "0 6px 18px -8px rgba(150, 130, 235, 0.22)",
        "cartoon-lg": "0 24px 60px -24px rgba(150, 130, 235, 0.32)",
        "cartoon-btn": "0 8px 24px rgba(180, 150, 255, 0.35)",
        "3d-card":
          "0 1px 0 rgba(255,255,255,0.9) inset, 0 16px 32px -12px rgba(150, 130, 235, 0.24), 0 30px 60px -24px rgba(30, 27, 46, 0.12)",
        "3d-lift": "0 22px 46px -14px rgba(150, 130, 235, 0.32), 0 44px 84px -28px rgba(30, 27, 46, 0.16)",
        "3d-btn":
          "0 1px 0 rgba(255,255,255,0.6) inset, 0 10px 28px rgba(180, 150, 255, 0.35)",
        "3d-btn-press":
          "0 1px 0 rgba(255,255,255,0.4) inset, 0 4px 14px rgba(180, 150, 255, 0.28)",
      },
      backgroundImage: {
        "holo-gradient":
          "linear-gradient(120deg, #E0C3FC 0%, #8EC5FC 35%, #FBC2EB 70%, #A6FFCB 100%)",
        "holo-cta":
          "linear-gradient(110deg, #B79CF7 0%, #A88CF5 30%, #9BB6F7 62%, #C9A6EF 100%)",
      },
      perspective: {
        scene: "1400px",
        card: "900px",
      },
      keyframes: {
        wiggle: {
          "0%, 100%": { transform: "rotate(-10deg)" },
          "50%": { transform: "rotate(10deg)" },
        },
        "holo-rotate": {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        "holo-float": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        wiggle: "wiggle 0.6s ease-in-out infinite",
        "holo-rotate": "holo-rotate 8s linear infinite",
        "holo-float": "holo-float 4s ease-in-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
