/** Pure client-side encoders, hashes, password generation and JWT decoding. */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBinary(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return binary;
}

export function toBase64(text: string): string {
  return btoa(bytesToBinary(encoder.encode(text)));
}

export function fromBase64(input: string): string {
  const binary = atob(input.trim().replace(/\s+/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return decoder.decode(bytes);
}

export function toHex(text: string): string {
  return Array.from(encoder.encode(text))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function fromHex(input: string): string {
  const cleaned = input.trim().replace(/^0x/i, "").replace(/\s+/g, "");
  if (cleaned.length % 2 !== 0 || /[^0-9a-f]/i.test(cleaned)) {
    throw new Error("Invalid hex string");
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return decoder.decode(bytes);
}

export function urlEncode(text: string): string {
  return encodeURIComponent(text);
}

export function urlDecode(input: string): string {
  return decodeURIComponent(input.trim());
}

export async function hashText(
  text: string,
  algorithm: "SHA-256" | "SHA-1"
): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto requires HTTPS or localhost");
  }
  const digest = await crypto.subtle.digest(algorithm, encoder.encode(text));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export interface PasswordOptions {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
}

export function generatePassword(options: PasswordOptions): string {
  const sets = [
    options.upper ? "ABCDEFGHJKLMNPQRSTUVWXYZ" : "",
    options.lower ? "abcdefghijkmnopqrstuvwxyz" : "",
    options.digits ? "23456789" : "",
    options.symbols ? "!@#$%^&*-_=+?~" : "",
  ].filter(Boolean);

  if (!sets.length) return "";
  const all = sets.join("");
  const random = new Uint32Array(options.length);
  crypto.getRandomValues(random);

  // Guarantee at least one character from each selected set.
  const chars: string[] = sets.map((set, index) => set[random[index] % set.length]);
  for (let i = chars.length; i < options.length; i++) {
    chars.push(all[random[i] % all.length]);
  }

  // Fisher-Yates shuffle using the same random buffer.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function passwordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: "Empty", color: "#64748b" };
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 15;
  const entropy = password.length * Math.log2(Math.max(pool, 1));

  if (entropy < 40) return { score: 25, label: "Weak", color: "#f43f5e" };
  if (entropy < 65) return { score: 50, label: "Fair", color: "#fbbf24" };
  if (entropy < 90) return { score: 75, label: "Strong", color: "#38bdf8" };
  return { score: 100, label: "Excellent", color: "#22c55e" };
}

function decodeBase64Url(segment: string): string {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const base64 = padded.padEnd(padded.length + ((4 - (padded.length % 4)) % 4), "=");
  return fromBase64(base64);
}

export function decodeJwt(token: string): { header: string; payload: string } {
  const parts = token.trim().split(".");
  if (parts.length !== 3) {
    throw new Error("A JWT has three dot-separated parts");
  }
  const header = JSON.parse(decodeBase64Url(parts[0]));
  const payload = JSON.parse(decodeBase64Url(parts[1]));
  return {
    header: JSON.stringify(header, null, 2),
    payload: JSON.stringify(payload, null, 2),
  };
}
