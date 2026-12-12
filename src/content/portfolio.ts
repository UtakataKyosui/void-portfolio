// Stitch のモバイルデザインに含まれていた仮のコンテンツ。公開前に実際の内容へ差し替える。
export const site = {
  brand: "Abyssal.Dev",
  name: "Julian Vance",
  role: "Creative Frontend & Systems Engineer",
  intro:
    "Crafting calm, resilient web interfaces and low-latency systems. Focused on fluid typography, tactile micro-interactions, and architectures that feel effortless beneath the surface.",
  availability: "Available for select collaborations",
  location: "Seattle, WA",
  copyright: "© 2025 Abyssal.Dev. All rights reserved.",
} as const;

export const navItems = [
  { label: "Works", href: "#works" },
  { label: "Profile", href: "#profile" },
  { label: "Contact", href: "#contact" },
] as const;

export type Project = {
  title: string;
  description: string;
  tags: ReadonlyArray<string>;
  href: string;
  linkLabel: string;
};

export const projects: ReadonlyArray<Project> = [
  {
    title: "Pelagic Telemetry",
    description:
      "Real-time oceanographic sensor dashboard streaming WebGL bathymetry and acoustic buoy metrics with sub-second latency.",
    tags: ["TypeScript", "WebGL", "Rust"],
    href: "#works",
    linkLabel: "View Case Study",
  },
  {
    title: "Hydrophone Synth",
    description:
      "Browser-based granular synthesizer built on WebAssembly and AudioWorklets for sculpting ambient underwater soundscapes.",
    tags: ["WebAudio", "Wasm", "React"],
    href: "#works",
    linkLabel: "Launch Experiment",
  },
  {
    title: "Benthic UI",
    description:
      "Accessible, zero-runtime CSS component primitives designed for high-contrast dark interfaces and keyboard-first workflows.",
    tags: ["Design Systems", "Tailwind", "A11y"],
    href: "#works",
    linkLabel: "Read Documentation",
  },
];

export const profile = {
  bio: "I build software that respects attention. Over the past eight years I have architected design systems, real-time telemetry dashboards, and browser-native creative tools. My work sits at the intersection of visual restraint and systems performance.",
  summary: "Seattle, WA · 8+ years in Frontend & Systems",
  stack: ["TypeScript", "React / Next.js", "Rust & Wasm", "WebGL / Shaders", "Design Systems"],
} as const;

export const socials = [
  { label: "GitHub", href: "https://github.com" },
  { label: "X / Twitter", href: "https://x.com" },
  { label: "LinkedIn", href: "https://linkedin.com" },
] as const;
