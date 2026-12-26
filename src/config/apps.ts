export type AppId = "cyberlab" | "studio" | "mixer" | "offer";

export interface AppEntry {
  id: AppId;
  label: string;
  description: string;
  icon: string;
  keywords: string[];
}

export const APPS: AppEntry[] = [
  {
    id: "cyberlab",
    label: "Cyber Lab",
    description: "Encoders, hashes, password generator & JWT decoder",
    icon: "🔐",
    keywords: ["security", "crypto", "encode", "hash", "base64", "jwt", "password"],
  },
  {
    id: "studio",
    label: "Theme Studio",
    description: "Themes, accents, custom hue & ambience controls",
    icon: "🎨",
    keywords: ["theme", "color", "accent", "hue", "customize", "settings"],
  },
  {
    id: "mixer",
    label: "Soundscape Mixer",
    description: "Layer rain, lo-fi pulse & keyboard clicks",
    icon: "🎚️",
    keywords: ["ambient", "sound", "audio", "rain", "lofi", "mixer"],
  },
  {
    id: "offer",
    label: "Offer Builder",
    description: "Compose a ready-to-send collaboration email",
    icon: "✉️",
    keywords: ["hire", "contact", "email", "internship", "freelance", "offer"],
  },
];
