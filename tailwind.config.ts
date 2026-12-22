import type { Config } from "tailwindcss";

function token(cssVar: string): string {
  return (({ opacityValue }: { opacityValue?: string }) => {
    if (opacityValue === undefined || opacityValue.startsWith("var(")) {
      return `var(${cssVar})`;
    }
    const pct = Number(opacityValue);
    if (!Number.isNaN(pct)) {
      return `color-mix(in srgb, var(${cssVar}) ${Math.round(pct * 1000) / 10}%, transparent)`;
    }
    return `color-mix(in srgb, var(${cssVar}) calc(${opacityValue} * 100%), transparent)`;
  }) as unknown as string;
}

const config: Config = {
  darkMode: ["class"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  safelist: [
    "bg-hint",
    "text-hint",
    "border-hint",
    "bg-hint/20",
    "bg-hint/90",
    "border-hint/50",
    "border-hint/60",
  ],
  theme: {
    extend: {
      colors: {
        canvas: token("--canvas"),
        surface: {
          DEFAULT: token("--surface"),
          subtle: token("--surface-subtle"),
          hover: token("--surface-hover"),
          elevated: token("--surface-elevated"),
        },
        ink: {
          1: token("--ink-1"),
          2: token("--ink-2"),
          3: token("--ink-3"),
          cta: token("--ink-cta"),
          "cta-fg": token("--ink-cta-fg"),
          "cta-hover": token("--ink-cta-hover"),
        },
        brand: {
          DEFAULT: token("--accent"),
          ink: token("--accent-ink"),
          tint: token("--accent-tint"),
          border: token("--accent-border"),
        },
        positive: {
          DEFAULT: token("--positive"),
          tint: token("--positive-tint"),
          border: token("--positive-border"),
        },
        warn: {
          DEFAULT: token("--warn"),
          tint: token("--warn-tint"),
          border: token("--warn-border"),
        },
        danger: {
          DEFAULT: token("--danger"),
          tint: token("--danger-tint"),
          border: token("--danger-border"),
        },
        background: token("--canvas"),
        foreground: token("--ink-1"),
        card: {
          DEFAULT: token("--surface"),
          foreground: token("--ink-1"),
        },
        popover: {
          DEFAULT: token("--surface"),
          foreground: token("--ink-1"),
        },
        primary: {
          DEFAULT: token("--accent"),
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: token("--surface-subtle"),
          foreground: token("--ink-1"),
        },
        muted: {
          DEFAULT: token("--surface-subtle"),
          foreground: token("--ink-2"),
        },
        accent: {
          DEFAULT: token("--surface-hover"),
          foreground: token("--ink-1"),
        },
        destructive: {
          DEFAULT: token("--danger"),
          foreground: "#ffffff",
        },
        border: {
          DEFAULT: token("--border"),
          subtle: token("--border-subtle"),
          strong: token("--border-strong"),
          rail: token("--rail-border"),
        },
        input: token("--border-strong"),
        ring: token("--accent"),
        easy: token("--positive"),
        medium: token("--warn"),
        hard: token("--danger"),
        hint: token("--accent-ink"),
        warning: token("--warn"),
        recall: token("--accent-ink"),
      },
      fontFamily: {
        sans: ["var(--font-geist-sans, -apple-system)", "Inter", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        host: ["var(--font-host, system-ui)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono, ui-monospace)", '"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        sheet: "var(--shadow-sheet)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
        "in-out-strong": "cubic-bezier(0.77, 0, 0.175, 1)",
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
      transitionDuration: {
        press: "145ms",
        tooltip: "140ms",
        popover: "180ms",
        modal: "240ms",
        toast: "280ms",
      },
    },
  },
  plugins: [],
};

export default config;
