/**
 * Personal OS — edit this file to keep the terminal's `now` and `hire`
 * commands in sync with what you are actually doing.
 */
export const personalOS = {
  version: "2.0",
  lastUpdated: "December 2026",

  availability: {
    status: "open" as const,
    label: "Open to internships, freelance & collaborations",
    responseTime: "Usually replies within 24 hours",
    location: "Pune, India · Remote-friendly",
    timezone: "IST (UTC+5:30)",
    roles: ["Full-Stack Developer", "AI / ML Engineer", "Security Researcher"],
  },

  now: {
    building: [
      {
        name: "Personal OS terminal",
        detail: "Turning this portfolio terminal into a real command center.",
      },
      {
        name: "365 Projects in 365 Days",
        detail: "Shipping one project a day and writing down what breaks.",
      },
      {
        name: "Open-source security experiments",
        detail: "Small utilities around OSINT, automation, and network recon.",
      },
    ],
    learning: [
      {
        name: "Next.js App Router internals",
        detail: "Server components, caching layers, and edge rendering.",
      },
      {
        name: "Offensive security labs",
        detail: "Practical pentesting, OSINT workflows, and network recon.",
      },
      {
        name: "System design fundamentals",
        detail: "Designing APIs and data models that survive real traffic.",
      },
    ],
    stack: ["Next.js", "TypeScript", "Python", "React", "Linux"],
  },

  githubActivity: {
    username: "iamaryanbhalsing",
    /** Shown when the public GitHub API is rate-limited or offline. */
    fallback: "Shipping something new this week",
  },

  email: "aryanbhalsing7090@gmail.com",
  github: "https://github.com/iamaryanbhalsing",
  linkedin: "https://linkedin.com/in/iamaryanbhalsing",
} as const;

export type PersonalOS = typeof personalOS;
