import { projects, type Project } from "@/config/projects";
import { skillCategories } from "@/config/skills";
import { certifications } from "@/config/certifications";
import { education } from "@/config/timeline";
import { personalOS } from "@/config/personalOs";

/**
 * A tiny, dependency-free retrieval layer over the portfolio's real data.
 * Documents are indexed at module load and scored against the visitor's
 * question, then the best-matching document supplies the answer. Everything
 * runs in the browser — no API keys and no data leaves the page.
 */

export type KnowledgeSource =
  | "profile"
  | "projects"
  | "skills"
  | "experience"
  | "education"
  | "certifications"
  | "contact"
  | "now";

export interface KnowledgeLink {
  label: string;
  href: string;
}

export interface KnowledgeDoc {
  id: string;
  source: KnowledgeSource;
  title: string;
  topics: string[];
  content: string;
  answer: string;
  links?: KnowledgeLink[];
}

export interface AskResponse {
  text: string;
  sources: KnowledgeSource[];
  links: KnowledgeLink[];
  suggestions: string[];
}

export const SUGGESTED_QUESTIONS = [
  "What's your best project?",
  "What's your tech stack?",
  "Are you open to internships?",
  "Tell me about your security work",
];

const DEFAULT_SUGGESTIONS: Record<KnowledgeSource, string[]> = {
  profile: ["What's your best project?", "What's your tech stack?", "Are you open to internships?"],
  projects: ["Tell me about the virtual mouse", "Which projects use Python?", "What's your best project?"],
  skills: ["What's your strongest language?", "Tell me about your AI work", "What's your security experience?"],
  experience: ["Are you open to internships?", "What's your tech stack?", "How can I contact you?"],
  education: ["What are you studying?", "What certifications do you have?", "What's your tech stack?"],
  certifications: ["Tell me about your AI work", "What's your security experience?", "What are you learning now?"],
  contact: ["Are you open to internships?", "What's your best project?", "Tell me about your experience"],
  now: ["Tell me about your projects", "What's your tech stack?", "Are you open to internships?"],
};

const CATEGORY_LABEL: Record<Project["category"], string> = {
  ai: "AI / ML",
  security: "security",
  fullstack: "full-stack",
  cloud: "cloud",
};

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "can",
  "could", "did", "do", "does", "for", "from", "had", "has", "have", "he",
  "her", "here", "his", "how", "i", "if", "in", "into", "is", "it", "its",
  "me", "my", "of", "on", "or", "our", "please", "she", "should", "so",
  "some", "such", "tell", "than", "that", "the", "their", "them", "then",
  "there", "these", "they", "this", "those", "to", "too", "us", "was", "we",
  "were", "what", "when", "where", "which", "who", "why", "will", "with",
  "would", "you", "your",
]);

const SYNONYMS: Record<string, string[]> = {
  ai: ["ml", "machine", "learning", "tensorflow", "keras", "opencv", "mediapipe", "nlp"],
  ml: ["ai", "machine", "learning"],
  nlp: ["ai", "chatbot", "text"],
  web: ["fullstack", "full", "stack", "react", "next.js", "javascript", "frontend", "backend"],
  frontend: ["react", "next.js", "javascript", "html", "css"],
  backend: ["node", "express", "flask", "api", "mongodb"],
  fullstack: ["full", "stack", "web", "react", "next.js", "node"],
  security: ["cybersecurity", "hacking", "ethical", "osint", "network", "linux", "pentest"],
  hacking: ["security", "cybersecurity", "ethical", "osint"],
  job: ["hire", "internship", "available", "work", "roles", "opportunity"],
  hire: ["job", "internship", "available", "contact", "roles"],
  internship: ["job", "hire", "available", "opportunity"],
  contact: ["email", "github", "linkedin", "reach", "hire"],
  resume: ["cv", "experience", "education", "skills"],
  cv: ["resume"],
  education: ["college", "university", "mit", "mitaoe", "student", "degree"],
  college: ["education", "mit", "mitaoe", "student"],
  tech: ["stack", "technologies", "tools", "languages", "frameworks"],
  stack: ["tech", "technologies", "tools", "languages", "frameworks"],
  project: ["projects", "built", "repos"],
  projects: ["project", "built", "repos", "repositories"],
  repos: ["projects", "github"],
  music: ["song", "listening", "playlist", "player"],
  best: ["favorite", "strongest", "top", "proudest"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

const projectAnswerList = projects
  .map((project) => `• ${project.title} — ${project.description}`)
  .join("\n");

const skillSummary = skillCategories
  .map(
    (category) =>
      `• ${category.title}: ${category.skills
        .map((skill) => `${skill.name} ${skill.proficiency}%`)
        .join(", ")}`
  )
  .join("\n");

const topSkills = skillCategories
  .flatMap((category) => category.skills)
  .slice()
  .sort((a, b) => b.proficiency - a.proficiency)
  .slice(0, 6);

const topSkillAnswer = topSkills
  .map((skill, index) => `${index + 1}. ${skill.name} — ${skill.proficiency}%`)
  .join("\n");

const projectDocs: KnowledgeDoc[] = projects.map((project) => {
  const tech = project.tags.map((tag) => tag.label).join(", ");
  const links: KnowledgeLink[] = [];
  if (project.links.live) links.push({ label: "Live demo", href: project.links.live });
  if (project.links.github) links.push({ label: "Source code", href: project.links.github });
  if (links.length === 0) links.push({ label: "Projects", href: "#projects" });

  return {
    id: `project-${project.id}`,
    source: "projects",
    title: project.title,
    topics: [
      project.id,
      project.title.toLowerCase(),
      CATEGORY_LABEL[project.category],
      ...project.tags.map((tag) => tag.label.toLowerCase()),
      project.flagship ? "flagship project" : "project",
    ],
    content: `${project.title}. ${project.description} ${project.longDescription} ${project.highlight}. Tech: ${tech}. Category: ${CATEGORY_LABEL[project.category]}.`,
    answer: `${project.title} — ${project.description}\n\nTech: ${tech}.\n${project.highlight}.`,
    links,
  };
});

export const knowledgeBase: KnowledgeDoc[] = [
  {
    id: "profile",
    source: "profile",
    title: "Aryan Bhalsing — profile",
    topics: [
      "who is aryan", "about", "yourself", "who are you", "about you",
      "about yourself", "what do you do", "introduce", "introduce yourself",
      "introduction", "bio", "background", "summary", "profile", "whoami",
      "aryan bhalsing", "tell me about aryan", "who is this",
    ],
    content:
      "Aryan Bhalsing is a full-stack developer and AI enthusiast. Computer IT Engineering student at MIT Academy of Engineering, Pune, 2022 to present. Interests: cybersecurity, AI/ML, cloud computing, open source, photography, gaming. 30+ repositories, 95+ GitHub stars. Goal: 365 projects in 365 days. Developer Program Member.",
    answer:
      "Aryan Bhalsing is a full-stack developer and AI enthusiast, currently a Computer/IT Engineering student at MIT Academy of Engineering, Pune (2022–present). He builds secure, scalable web apps and intelligent systems, has shipped 30+ public repositories with 95+ stars, and is working toward 365 projects in 365 days.",
    links: [
      { label: "About", href: "#about" },
      { label: "GitHub", href: personalOS.github },
    ],
  },
  {
    id: "best-project",
    source: "projects",
    title: "Best project",
    topics: [
      "best project", "favorite project", "proudest project", "flagship",
      "top project", "most popular", "strongest project", "best thing you built",
    ],
    content:
      "Hand Gesture Virtual Mouse is the flagship project with 16 GitHub stars. Python MediaPipe OpenCV PyAutoGUI computer vision cursor control.",
    answer:
      "The Hand Gesture Virtual Mouse is his flagship project. It uses a webcam to track hand landmarks with MediaPipe, processes frames with OpenCV, and maps gestures to cursor movement and clicks through PyAutoGUI — a real-time computer-vision mouse. It's the most popular repo with 16 stars.",
    links: [
      { label: "Source code", href: "https://github.com/iamaryanbhalsing/Hand-Gesture-Virtual-Mouse" },
      { label: "Projects", href: "#projects" },
    ],
  },
  {
    id: "projects-overview",
    source: "projects",
    title: "Projects overview",
    topics: [
      "projects", "portfolio", "repositories", "repos", "what have you built",
      "things you built", "highlighted projects", "show projects",
    ],
    content: `${projectAnswerList} AI/ML security full-stack cloud.`,
    answer: `Aryan has 30+ public repositories. The highlighted projects are:\n${projectAnswerList}\n\nThe flagship is the Hand Gesture Virtual Mouse (16 stars). Ask about any project by name for details.`,
    links: [
      { label: "Browse projects", href: "#projects" },
      { label: "GitHub", href: personalOS.github },
    ],
  },
  ...projectDocs,
  {
    id: "skills-overview",
    source: "skills",
    title: "Skills and tech stack",
    topics: [
      "skills", "tech stack", "stack", "technologies", "tools", "languages",
      "frameworks", "what can you do", "what do you know", "technical skills",
    ],
    content:
      "Python JavaScript C C++ Java HTML CSS React Next.js Flask Node Express TensorFlow Keras OpenCV MediaPipe Spring Boot cybersecurity ethical hacking OSINT network tools Git GitHub Docker AWS Linux Bash MongoDB Firebase.",
    answer: `Aryan's stack is broad. By category:\n${skillSummary}\n\nStrongest areas: Python, Git/GitHub, JavaScript, cybersecurity, and Linux.`,
    links: [{ label: "Skills", href: "#skills" }],
  },
  {
    id: "strongest-skills",
    source: "skills",
    title: "Strongest skills",
    topics: [
      "strongest", "best skill", "best skills", "most proficient", "good at",
      "expert", "top skills", "primary language", "best language", "favorite language",
    ],
    content: `Top skills by proficiency: ${topSkills.map((skill) => `${skill.name} ${skill.proficiency}%`).join(", ")}.`,
    answer: `By self-rated proficiency, the strongest skills are:\n${topSkillAnswer}\n\nPython leads at 90%, followed by Git/GitHub and JavaScript.`,
    links: [{ label: "Skills", href: "#skills" }],
  },
  {
    id: "python",
    source: "skills",
    title: "Python",
    topics: ["python", "python projects", "projects using python", "primary language"],
    content:
      "Python 90 percent. Used in Hand Gesture Virtual Mouse, FAQ Chatbot, Face Attendance System, Downdetector, automation, scripting.",
    answer:
      "Python is Aryan's strongest language (~90%). He uses it for computer vision (Hand Gesture Virtual Mouse, Face Attendance System), NLP (FAQ Chatbot with NLTK), monitoring scripts (Downdetector), and automation.",
    links: [{ label: "Projects", href: "#projects" }],
  },
  {
    id: "ai",
    source: "skills",
    title: "AI and machine learning",
    topics: [
      "ai", "ml", "machine learning", "artificial intelligence", "computer vision",
      "nlp", "tensorflow", "keras", "opencv", "mediapipe",
    ],
    content:
      "AI ML computer vision NLP projects: Hand Gesture Virtual Mouse, FAQ Chatbot, Face Attendance System. TensorFlow Keras OpenCV MediaPipe NLTK. IBM Introduction to AI and Data Science Fundamentals.",
    answer:
      "Aryan works on practical AI: computer vision with OpenCV/MediaPipe (Hand Gesture Virtual Mouse, Face Attendance System) and NLP with NLTK (FAQ Chatbot using TF-IDF + cosine similarity). He's comfortable with TensorFlow/Keras and holds IBM certificates in AI and Data Science.",
    links: [
      { label: "Projects", href: "#projects" },
      { label: "Skills", href: "#skills" },
    ],
  },
  {
    id: "security",
    source: "skills",
    title: "Cybersecurity",
    topics: [
      "security", "cybersecurity", "hacking", "ethical hacking", "osint",
      "pentest", "penetration testing", "network security",
    ],
    content:
      "Cybersecurity 75%, ethical hacking 65%, OSINT 60%, network tools 55%. Google Cybersecurity Certificate, Linux Essentials. Offensive security labs, OSINT workflows, network recon.",
    answer:
      "Cybersecurity is a core focus. Aryan is self-rated ~75% in cybersecurity, 65% in ethical hacking, 60% in OSINT, and 55% with network tools. He holds the Google Cybersecurity Certificate and Linux Essentials, and explores offensive-security labs, OSINT workflows, and network recon.",
    links: [
      { label: "Certifications", href: "#certifications" },
      { label: "Skills", href: "#skills" },
    ],
  },
  {
    id: "fullstack",
    source: "skills",
    title: "Full-stack development",
    topics: [
      "fullstack", "full-stack", "web development", "frontend", "backend",
      "react", "next.js", "node", "express", "api", "javascript",
    ],
    content:
      "React Next.js TypeScript JavaScript Node Express Flask MongoDB Tailwind. UniVote blockchain voting. This portfolio Next.js 16 React 19 Tailwind v4.",
    answer:
      "On the full-stack side Aryan works with React/Next.js, TypeScript/JavaScript, Node.js/Express, Flask, MongoDB, and Tailwind. Projects include UniVote (blockchain voting with Node.js, Solidity, MongoDB) and this portfolio (Next.js 16, React 19, Tailwind v4).",
    links: [
      { label: "Projects", href: "#projects" },
      { label: "Skills", href: "#skills" },
    ],
  },
  {
    id: "cloud",
    source: "skills",
    title: "Cloud and deployment",
    topics: [
      "cloud", "aws", "cloudflare", "serverless", "deployment", "deploy",
      "docker", "edge",
    ],
    content:
      "GitHub Info API on Cloudflare Workers. FAQ Chatbot deployed on Render. AWS Cloud 45%, Docker 45%, Linux Bash 70%. Serverless edge.",
    answer:
      "Cloud experience includes a serverless GitHub Info API on Cloudflare Workers, an FAQ chatbot deployed on Render, and familiarity with AWS, Docker, and Linux (~45–70% self-rated).",
    links: [{ label: "Projects", href: "#projects" }],
  },
  {
    id: "education",
    source: "education",
    title: "Education",
    topics: [
      "education", "college", "university", "degree", "student", "mit",
      "mitaoe", "study", "coursework", "b.tech",
    ],
    content:
      "B.Tech Computer IT Engineering at MIT Academy of Engineering, Pune, 2022 to present. Coursework: artificial intelligence, cybersecurity, cloud computing. Course projects, Git, agile workflows.",
    answer: `Aryan is pursuing a B.Tech in Computer/IT Engineering at MIT Academy of Engineering, Pune (${education[0]?.period ?? "2022–present"}). His coursework focuses on AI, cybersecurity, and cloud computing, with team projects using Git and agile workflows.`,
    links: [{ label: "Experience", href: "#experience" }],
  },
  {
    id: "experience",
    source: "experience",
    title: "Experience and internships",
    topics: [
      "experience", "work experience", "internship", "intern", "jobs",
      "employment", "freelance", "professional",
    ],
    content:
      "CS student actively looking for internship opportunities in full-stack development, cybersecurity ethical hacking, and AI/ML engineering. Hands-on experience from 30+ shipped personal and course projects. Git and agile workflows. Freelance project work.",
    answer:
      "Aryan is a CS student actively looking for internship opportunities in full-stack development, cybersecurity/ethical hacking, and AI/ML engineering. His hands-on experience comes from 30+ shipped personal and course projects, plus freelance work using Git and agile workflows. He doesn't list formal full-time roles yet.",
    links: [
      { label: "Experience", href: "#experience" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    id: "certifications",
    source: "certifications",
    title: "Certifications",
    topics: ["certifications", "certificates", "certified", "credentials", "courses"],
    content: certifications
      .map((certification) => `${certification.name} by ${certification.issuer} (${certification.date})`)
      .join(". "),
    answer: `Aryan holds:\n${certifications
      .map((certification) => `• ${certification.name} — ${certification.issuer} (${certification.date})`)
      .join("\n")}`,
    links: [{ label: "Certifications", href: "#certifications" }],
  },
  {
    id: "availability",
    source: "contact",
    title: "Availability and roles",
    topics: [
      "hire", "available", "open to work", "availability", "internship", "job",
      "roles", "freelance", "collaboration", "opportunities", "recruiter",
    ],
    content: `${personalOS.availability.label}. ${personalOS.availability.responseTime}. ${personalOS.availability.location}. ${personalOS.availability.timezone}. Roles: ${personalOS.availability.roles.join(", ")}.`,
    answer: `Aryan is ${personalOS.availability.label.toLowerCase()}.\n\nPreferred roles: ${personalOS.availability.roles.join(", ")}.\nBased in ${personalOS.availability.location} (${personalOS.availability.timezone}). ${personalOS.availability.responseTime}.`,
    links: [
      { label: "Contact", href: "#contact" },
      { label: "Email", href: `mailto:${personalOS.email}` },
    ],
  },
  {
    id: "contact",
    source: "contact",
    title: "Contact",
    topics: [
      "contact", "email", "reach", "message", "get in touch", "github",
      "linkedin", "leetcode",
    ],
    content: `Email ${personalOS.email}. GitHub ${personalOS.github}. LinkedIn ${personalOS.linkedin}. LeetCode. Replies within 24 hours.`,
    answer: `You can reach Aryan at ${personalOS.email}.\n\nGitHub: ${personalOS.github}\nLinkedIn: ${personalOS.linkedin}\n\nHe usually replies within 24 hours and is open to internships, freelance, and collaborations.`,
    links: [
      { label: "Contact section", href: "#contact" },
      { label: "Email", href: `mailto:${personalOS.email}` },
    ],
  },
  {
    id: "now",
    source: "now",
    title: "Current focus",
    topics: [
      "now", "currently", "building", "learning", "working on", "focus",
      "latest", "what are you doing",
    ],
    content: `Building: ${personalOS.now.building.map((item) => `${item.name} — ${item.detail}`).join(". ")}. Learning: ${personalOS.now.learning.map((item) => `${item.name} — ${item.detail}`).join(". ")}. Stack: ${personalOS.now.stack.join(", ")}.`,
    answer: `Right now Aryan is building:\n${personalOS.now.building
      .map((item) => `• ${item.name} — ${item.detail}`)
      .join("\n")}\n\nAnd learning:\n${personalOS.now.learning
      .map((item) => `• ${item.name} — ${item.detail}`)
      .join("\n")}`,
    links: [{ label: "Projects", href: "#projects" }],
  },
  {
    id: "interests",
    source: "profile",
    title: "Interests",
    topics: [
      "interests", "hobbies", "fun", "outside code", "photography", "gaming",
      "open source",
    ],
    content:
      "Interests: cybersecurity, AI/ML, cloud computing, open source, photography, gaming.",
    answer:
      "Outside of code, Aryan is into cybersecurity, AI/ML, cloud computing, open source, photography, and gaming. He believes good software starts with understanding the people who use it.",
    links: [{ label: "About", href: "#about" }],
  },
  {
    id: "portfolio",
    source: "profile",
    title: "This portfolio and assistant",
    topics: [
      "this website", "this portfolio", "site built", "terminal", "living now",
      "personal os", "rag", "chat", "how does this work", "are you chatgpt",
      "what ai",
    ],
    content:
      "Portfolio built with Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, anime.js, Lenis. Includes a Personal OS terminal, Living Now status dashboard, and this lightweight in-browser RAG assistant. No API keys, no data leaves the browser.",
    answer:
      "This portfolio is built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and shadcn/ui. It includes a command terminal ('Personal OS'), a Living Now status dashboard, and this lightweight in-browser RAG assistant — answers are retrieved from Aryan's portfolio data locally, with no API keys and no data leaving your browser.",
    links: [{ label: "Back to top", href: "#hero" }],
  },
  {
    id: "resume",
    source: "experience",
    title: "Resume summary",
    topics: ["resume", "cv", "download resume", "one page"],
    content:
      "Resume summary: CS student at MIT Academy of Engineering Pune, full-stack developer and AI enthusiast, 30+ projects, certifications in AI, data science, cybersecurity, Linux. Open to internships.",
    answer: `Resume in brief: Aryan is a CS student at MIT Academy of Engineering, Pune, building across full-stack, AI/ML, and cybersecurity, with 30+ projects and certifications in AI, data science, cybersecurity, and Linux.\n\nHe's open to internships and freelance work — email ${personalOS.email} to request the full resume.`,
    links: [{ label: "Email", href: `mailto:${personalOS.email}` }],
  },
];

interface IndexedDoc {
  doc: KnowledgeDoc;
  tokens: Map<string, number>;
  titleTokens: Set<string>;
  topicTokens: Set<string>;
  phraseTopics: string[];
}

const INDEX: IndexedDoc[] = knowledgeBase.map((doc) => {
  const allTokens = tokenize(`${doc.title} ${doc.topics.join(" ")} ${doc.content}`);
  const tokens = new Map<string, number>();
  for (const token of allTokens) {
    tokens.set(token, (tokens.get(token) ?? 0) + 1);
  }

  return {
    doc,
    tokens,
    titleTokens: new Set(tokenize(doc.title)),
    topicTokens: new Set(tokenize(doc.topics.join(" "))),
    phraseTopics: doc.topics.filter((topic) => topic.includes(" ") && topic.length > 4),
  };
});

function expandTokens(tokens: string[]): string[] {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    for (const synonym of SYNONYMS[token] ?? []) {
      expanded.add(synonym);
    }
  }
  return Array.from(expanded);
}

function fallback(): AskResponse {
  return {
    text:
      "I'm not sure about that one yet. I can answer questions about Aryan's projects, tech stack, experience, education, certifications, current focus, or how to get in touch. Try one of these:",
    sources: [],
    links: [],
    suggestions: SUGGESTED_QUESTIONS,
  };
}

export function answerQuestion(rawQuery: string): AskResponse {
  const query = rawQuery.trim();
  if (!query) return fallback();

  const normalized = query.toLowerCase();
  const queryTokens = expandTokens(tokenize(normalized));

  // A single weak content match (e.g. "computing" in "quantum computing")
  // should not beat the honest "I don't know" fallback.
  const MIN_SCORE = 1.5;

  const scored = INDEX.map((entry) => {
    let score = 0;

    for (const token of queryTokens) {
      const frequency = entry.tokens.get(token) ?? 0;
      if (frequency === 0) continue;

      score += Math.min(frequency, 8) * 0.5;
      if (entry.titleTokens.has(token)) score += 2;
      if (entry.topicTokens.has(token)) score += 1.5;
    }

    for (const phrase of entry.phraseTopics) {
      if (normalized.includes(phrase)) score += 5;
    }

    return { entry, score };
  })
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return fallback();

  const best = scored[0];
  const runnersUp = scored.slice(1, 3);

  const sources = Array.from(
    new Set<KnowledgeSource>([
      best.entry.doc.source,
      ...runnersUp
        .filter((runner) => runner.score >= best.score * 0.6)
        .map((runner) => runner.entry.doc.source),
    ])
  );

  let text = best.entry.doc.answer;
  const related = runnersUp.find(
    (runner) =>
      runner.score >= best.score * 0.6 &&
      runner.entry.doc.source !== best.entry.doc.source
  );

  if (related) {
    const firstLine =
      related.entry.doc.answer.split("\n").find((line) => line.trim().length > 0) ?? "";
    if (firstLine) text += `\n\nRelated: ${firstLine}`;
  }

  return {
    text,
    sources,
    links: best.entry.doc.links ?? [],
    suggestions: DEFAULT_SUGGESTIONS[best.entry.doc.source],
  };
}
