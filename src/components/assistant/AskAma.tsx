"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, CornerDownLeft, Send, Sparkles, Trash2, X } from "lucide-react";
import {
  answerQuestion,
  SUGGESTED_QUESTIONS,
  type KnowledgeLink,
  type KnowledgeSource,
} from "@/lib/askAma";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: KnowledgeSource[];
  links?: KnowledgeLink[];
  suggestions?: string[];
}

const SOURCE_LABEL: Record<KnowledgeSource, string> = {
  profile: "Profile",
  projects: "Projects",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  certifications: "Certifications",
  contact: "Contact",
  now: "Now",
};

const GREETING: ChatMessage = {
  id: 0,
  role: "assistant",
  text: "Hey, I'm Aryan's portfolio assistant. Ask me anything about his projects, stack, experience, certifications, or availability — I answer from his real portfolio data, right here in your browser.",
  suggestions: SUGGESTED_QUESTIONS,
};

function MessageBubble({
  message,
  isLatest,
  onSuggestion,
  onLink,
}: {
  message: ChatMessage;
  isLatest: boolean;
  onSuggestion: (question: string) => void;
  onLink: (link: KnowledgeLink) => void;
}) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[88%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-1.5`}>
        <div
          className={
            isUser
              ? "rounded-2xl rounded-br-md bg-gradient-to-br from-brand to-brandSecondary px-3 py-2 text-sm font-medium text-background"
              : "rounded-2xl rounded-bl-md border border-border/60 bg-background/50 px-3 py-2 text-sm leading-relaxed text-foreground"
          }
        >
          <p className="whitespace-pre-line break-words">{message.text}</p>
        </div>

        {!isUser && (message.sources?.length || message.links?.length) ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {message.sources?.map((source) => (
              <span
                key={source}
                className="rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand"
              >
                {SOURCE_LABEL[source]}
              </span>
            ))}
            {message.links?.map((link) => (
              <button
                key={`${link.label}-${link.href}`}
                type="button"
                onClick={() => onLink(link)}
                className="rounded-full border border-border/60 bg-background/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:border-brand/40 hover:text-brand"
              >
                {link.label} →
              </button>
            ))}
          </div>
        ) : null}

        {!isUser && isLatest && message.suggestions?.length ? (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {message.suggestions.slice(0, 3).map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => onSuggestion(question)}
                className="rounded-full border border-border/60 bg-surface/60 px-2.5 py-1 text-[10px] text-muted-foreground transition-colors hover:border-brand/40 hover:text-brand"
              >
                {question}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AskAma() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const nextId = useRef(1);
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    inputRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, thinking, open]);

  const ask = (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || thinking) return;

    const userMessage: ChatMessage = {
      id: nextId.current++,
      role: "user",
      text: question,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setThinking(true);

    timerRef.current = window.setTimeout(() => {
      const response = answerQuestion(question);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "assistant",
          text: response.text,
          sources: response.sources,
          links: response.links,
          suggestions: response.suggestions,
        },
      ]);
      setThinking(false);
      timerRef.current = null;
    }, 520);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    ask(input);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      ask(input);
    }
  };

  const clearChat = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setThinking(false);
    setMessages([GREETING]);
    inputRef.current?.focus();
  };

  const handleLink = (link: KnowledgeLink) => {
    if (link.href.startsWith("#")) {
      setOpen(false);
      window.setTimeout(() => {
        document
          .querySelector(link.href)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
      return;
    }

    if (link.href.startsWith("mailto:")) {
      window.location.href = link.href;
      return;
    }

    window.open(link.href, "_blank", "noopener,noreferrer");
  };

  const latestAssistantId = [...messages].reverse().find((message) => message.role === "assistant")?.id;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="ask-ama-panel"
        aria-label={open ? "Close AI assistant" : "Ask Aryan's AI assistant"}
        className={`fixed bottom-24 right-6 z-50 flex items-center gap-2 rounded-full border px-3 py-2.5 text-xs font-semibold shadow-xl backdrop-blur-md transition-all duration-300 sm:px-4 ${
          open
            ? "border-border/60 bg-surface/90 text-muted-foreground"
            : "border-brand/30 bg-surface/90 text-foreground shadow-brand/20 hover:border-brand/60"
        }`}
      >
        {open ? (
          <X className="h-4 w-4" />
        ) : (
          <span className="relative flex h-4 w-4 items-center justify-center">
            <Sparkles className="h-4 w-4 text-brand" />
            <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-brandSecondary animate-pulse motion-reduce:animate-none" />
          </span>
        )}
        <span className="hidden sm:inline">{open ? "Close" : "Ask me anything"}</span>
      </button>

      {open && (
        <div className="fixed bottom-40 left-4 right-4 z-50 flex max-h-[min(32rem,calc(100vh-12rem))] flex-col overflow-hidden rounded-3xl fade-in-up sm:left-auto sm:right-6 sm:w-[24rem]">
          <div id="ask-ama-panel" role="dialog" aria-label="Ask Aryan's AI assistant" className="glass-panel flex min-h-0 flex-col overflow-hidden rounded-3xl shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between gap-3 border-b border-border/50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brandSecondary text-background">
                  <Bot className="h-5 w-5" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-green-400" />
                </span>
                <div>
                  <p className="font-heading text-sm font-semibold leading-tight">Ask Aryan</p>
                  <p className="text-[10px] text-muted-foreground">
                    AI assistant · answers from his portfolio
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearChat}
                  aria-label="Clear conversation"
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
  
            <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isLatest={message.id === latestAssistantId}
                  onSuggestion={ask}
                  onLink={handleLink}
                />
              ))}
  
              {thinking ? (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border/60 bg-background/50 px-3 py-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand animate-bounce motion-reduce:animate-none" />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-brand animate-bounce motion-reduce:animate-none"
                      style={{ animationDelay: "120ms" }}
                    />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-brand animate-bounce motion-reduce:animate-none"
                      style={{ animationDelay: "240ms" }}
                    />
                  </div>
                </div>
              ) : null}
            </div>
  
            <form onSubmit={handleSubmit} className="border-t border-border/50 p-3">
              <div className="flex items-end gap-2 rounded-2xl border border-border/60 bg-background/50 px-3 py-2 focus-within:border-brand/50">
                <label htmlFor="ask-ama-input" className="sr-only">
                  Ask a question about Aryan
                </label>
                <textarea
                  id="ask-ama-input"
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about projects, stack, experience…"
                  className="max-h-24 min-h-5 flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || thinking}
                  aria-label="Send question"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brandSecondary text-background transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground/70">
                <CornerDownLeft className="h-2.5 w-2.5" />
                Enter to send · Shift+Enter for a new line
              </p>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
