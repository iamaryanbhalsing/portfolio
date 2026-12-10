"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  GitCommitHorizontal,
  GraduationCap,
  Hammer,
  Headphones,
  Play,
  X,
} from "lucide-react";
import { personalOS } from "@/config/personalOs";
import { OPEN_MUSIC_EVENT, useMusicState } from "@/lib/musicState";
import {
  fetchLatestActivity,
  formatRelativeTime,
  type GitHubActivity,
} from "@/lib/githubActivity";

interface ActivityState extends GitHubActivity {
  relative: string;
}

function Equalizer({ active }: { active: boolean }) {
  const bars = [0.45, 0.9, 0.65, 1, 0.5];

  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
      {bars.map((height, index) => (
        <span
          key={index}
          className={`w-[2px] rounded-full bg-green-400 ${
            active ? "living-eq-bar" : "opacity-40"
          }`}
          style={{
            height: `${height * 12}px`,
            animationDelay: `${index * 110}ms`,
          }}
        />
      ))}
    </span>
  );
}

function NowRow({
  icon,
  label,
  name,
  detail,
  extra,
}: {
  icon: React.ReactNode;
  label: string;
  name?: string;
  detail?: string;
  extra: number;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-2.5">
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {icon}
        {label}
        {extra > 0 && (
          <span className="ml-auto normal-case tracking-normal text-[10px] text-muted-foreground/70">
            +{extra} more
          </span>
        )}
      </div>
      <p className="mt-1 text-sm font-medium">{name}</p>
      <p className="text-[11px] leading-snug text-muted-foreground">{detail}</p>
    </div>
  );
}

export function LivingNow() {
  const [open, setOpen] = useState(false);
  const [activity, setActivity] = useState<ActivityState | null>(null);
  const music = useMusicState();
  const { now, availability } = personalOS;

  const building = now.building[0];
  const learning = now.learning[0];

  useEffect(() => {
    let cancelled = false;

    fetchLatestActivity(personalOS.githubActivity.username).then((result) => {
      if (cancelled || !result) return;
      setActivity({ ...result, relative: formatRelativeTime(result.at) });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const openPlayer = () => {
    window.dispatchEvent(new Event(OPEN_MUSIC_EVENT));
  };

  const goToContact = () => {
    setOpen(false);
    window.setTimeout(() => {
      document
        .getElementById("contact")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  return (
    <div className="fixed right-2 top-1/2 z-40 -translate-y-1/2 sm:right-3">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls="living-now-panel"
          aria-label="Open Living Now status"
          className="group flex flex-col items-center gap-2 rounded-l-2xl rounded-r-lg border border-border/60 bg-surface/90 px-2 py-3 shadow-xl shadow-black/30 backdrop-blur-md transition-colors hover:border-brand/50"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
          </span>
          {music.isPlaying ? (
            <Equalizer active />
          ) : (
            <Activity className="h-4 w-4 text-brand" />
          )}
          <span className="text-[9px] font-medium uppercase tracking-[0.24em] text-muted-foreground [writing-mode:vertical-rl]">
            {music.isPlaying ? "playing" : "now"}
          </span>
        </button>
      )}

      {open && (
        <aside
          id="living-now-panel"
          aria-label="Living Now status"
          className="glass-panel fade-in-up max-h-[calc(100vh-1.5rem)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl p-4 shadow-2xl shadow-black/40"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                </span>
                <h2 className="font-heading text-sm font-semibold tracking-tight">
                  Living Now
                </h2>
              </div>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Updated {personalOS.lastUpdated}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Collapse Living Now status"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-xl border border-brand/20 bg-gradient-to-br from-brand/10 via-brand/5 to-brandSecondary/10 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                <Headphones className="h-3 w-3" />
                Now playing
              </span>
              <Equalizer active={music.isPlaying} />
            </div>
            <p className="truncate font-heading text-sm font-semibold">
              {music.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {music.artist} · {music.bpm} BPM
            </p>
            <button
              type="button"
              onClick={openPlayer}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[11px] font-medium text-brand transition-colors hover:bg-brand/20"
            >
              <Play className="h-3 w-3" />
              {music.isPlaying ? "open player" : "play music"}
            </button>
          </div>

          <div className="mt-2 grid gap-2">
            <NowRow
              icon={<Hammer className="h-3 w-3" />}
              label="Building"
              name={building?.name}
              detail={building?.detail}
              extra={now.building.length - 1}
            />
            <NowRow
              icon={<GraduationCap className="h-3 w-3" />}
              label="Learning"
              name={learning?.name}
              detail={learning?.detail}
              extra={now.learning.length - 1}
            />
          </div>

          <div className="mt-2 rounded-xl border border-border/60 bg-background/40 p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              <GitCommitHorizontal className="h-3 w-3" />
              Last commit
            </div>
            {activity ? (
              <>
                <p className="mt-1 truncate text-sm font-medium">
                  <span className="text-brand">{activity.repo}</span>
                  <span className="text-muted-foreground"> · {activity.relative}</span>
                </p>
                {activity.message && (
                  <p className="truncate text-[11px] text-muted-foreground">
                    &ldquo;{activity.message}&rdquo;
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                {personalOS.githubActivity.fallback}
              </p>
            )}
            <a
              href={personalOS.github}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-brand hover:underline"
            >
              view GitHub <ArrowRight className="h-3 w-3" />
            </a>
          </div>

          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
              <span className="font-heading text-sm font-semibold">
                {availability.status === "open" ? "Open to work" : availability.status}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {availability.responseTime}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {availability.roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full border border-border/60 bg-background/40 px-2 py-0.5 text-[10px] text-muted-foreground"
                >
                  {role}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={goToContact}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-brand to-brandSecondary px-3 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Let&apos;s talk <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-3 border-t border-border/50 pt-2 text-[10px] text-muted-foreground/70">
            Type <span className="font-mono text-brand">now</span> in the terminal for
            the full log.
          </p>
        </aside>
      )}
    </div>
  );
}
