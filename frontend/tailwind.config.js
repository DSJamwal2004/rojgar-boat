/** ROJGAR Boat design tokens — evolved from the original ocean / sail-boat theme. */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Original sky/sea blues → "I want work" side
        ocean: {
          50: "#eff9ff", 100: "#dff1ff", 200: "#b8e5ff", 300: "#7dd3fc", 400: "#38bdf8",
          500: "#0ea5e9", 600: "#0284c7", 700: "#0369a1", 800: "#075985", 900: "#0c4a6e",
        },
        // Original green → "I need a worker" side, shifted to a friendlier sea-green
        sea: {
          50: "#ecfdf7", 100: "#d1faeb", 200: "#a7f3d6", 300: "#6ee7bb", 400: "#34d39c",
          500: "#10b981", 600: "#059669", 700: "#047857", 800: "#065f46", 900: "#064e3b",
        },
        // The boat's sail (#FF6B6B) → primary call-to-action accent
        coral: {
          50: "#fff3f1", 100: "#ffe4df", 200: "#ffccc4", 300: "#ffa89b", 400: "#ff8471",
          500: "#ff6b5b", 600: "#ec4d3d", 700: "#c73a2c", 800: "#a33327", 900: "#862f26",
        },
        // The sun (#FDB813) and flag (#FFD93D) → highlights
        sun: { 50: "#fffbeb", 100: "#fff3c4", 200: "#ffe78a", 300: "#ffd93d", 400: "#fdc624", 500: "#fdb813", 600: "#dd8d06", 700: "#b76509" },
        sand: { 50: "#fffcf7", 100: "#fff7ec", 200: "#fdebd3" },
        ink: { 900: "#0f2540", 800: "#1b3557", 700: "#34507a", 600: "#4f6a91", 500: "#6b7f9e" },
        teak: "#9a5b2e",
      },
      fontFamily: {
        display: ['"Baloo 2"', "system-ui", "sans-serif"],
        body: ['"Hind"', '"Noto Sans Devanagari"', "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        card: "0 1px 2px rgba(15,37,64,.06), 0 8px 24px -8px rgba(15,37,64,.14)",
        lift: "0 2px 4px rgba(15,37,64,.06), 0 18px 40px -12px rgba(15,37,64,.25)",
        glow: "0 10px 30px -10px rgba(255,107,91,.65)",
      },
      keyframes: {
        rise: { "0%": { opacity: 0, transform: "translateY(16px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
        fade: { "0%": { opacity: 0 }, "100%": { opacity: 1 } },
        pop: { "0%": { transform: "scale(.92)", opacity: 0 }, "100%": { transform: "scale(1)", opacity: 1 } },
        bob: { "0%,100%": { transform: "translateY(0) rotate(-2deg)" }, "50%": { transform: "translateY(-8px) rotate(2deg)" } },
        sway: { "0%,100%": { transform: "translateX(0)" }, "50%": { transform: "translateX(-25%)" } },
        spinslow: { to: { transform: "rotate(360deg)" } },
        drift: { "0%": { transform: "translateX(-10vw)" }, "100%": { transform: "translateX(110vw)" } },
        ping2: { "0%": { transform: "scale(1)", opacity: .7 }, "80%,100%": { transform: "scale(2.2)", opacity: 0 } },
        shimmer: { "0%": { backgroundPosition: "-400px 0" }, "100%": { backgroundPosition: "400px 0" } },
      },
      animation: {
        rise: "rise .6s cubic-bezier(.2,.7,.2,1) both",
        fade: "fade .35s ease-out both",
        pop: "pop .35s cubic-bezier(.2,.7,.2,1) both",
        bob: "bob 4s ease-in-out infinite",
        sway: "sway 9s ease-in-out infinite",
        "sway-slow": "sway 13s ease-in-out infinite",
        spinslow: "spinslow 40s linear infinite",
        drift: "drift 60s linear infinite",
        ping2: "ping2 1.8s cubic-bezier(0,0,.2,1) infinite",
        shimmer: "shimmer 1.4s linear infinite",
      },
    },
  },
  plugins: [],
};
