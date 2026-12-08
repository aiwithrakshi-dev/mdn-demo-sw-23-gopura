/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

export const FILM_TOKENS = {
  size: {
    width: 1920,
    height: 1080,
    fps: 30,
    browser: { x: 660, y: 132, width: 1180, height: 808 },
  },
  color: {
    lightBg: "#F7F6F2",
    lightSurface: "#FFFFFF",
    darkBg: "#0E0F11",
    darkSurface: "#16181B",
    ink: "#17181A",
    ink2: "#5F6066",
    darkInk: "#EDEBE6",
    primary: "#F2B33D",
    onPrimary: "#241800",
    link: "#7A4F00",
    line: "#DEDBD2",
  },
  motion: {
    xs: 0.1,
    sm: 0.18,
    md: 0.3,
    lg: 0.5,
    hero: 1.0,
    enterEase: "power3.out",
    exitEase: "power2.in",
    entrancePx: 12,
  },
  badge: { width: 192, height: 52, right: 24, bottom: 24 },
  credit: "Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
  contact: "WhatsApp Contact: +91 8861 241984",
} as const;
