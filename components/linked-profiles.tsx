"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import { ExternalLink } from "lucide-react";
import { SiCodeforces, SiLeetcode } from "react-icons/si";
import { linkProfile, refreshProfiles, unlinkProfile } from "@/app/actions/profile-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RatingChart } from "@/components/ui/rating-chart";
import { SheetSection } from "@/components/ui/sheet-section";
import { formatAgo } from "@/lib/logged-format";
import { isStale, SITES, type CodeforcesStats, type LeetCodeStats, type LinkedProfile, type ProfileSite } from "@/lib/linked-profiles";

const ICONS = { LEETCODE: SiLeetcode, CODEFORCES: SiCodeforces };
const num = (n: number) => n.toLocaleString("en-US");
const textButton = "font-medium text-ink-2 transition-colors duration-press ease-out hover:text-ink-1 disabled:opacity-50";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-[13px]">
      <dt className="text-ink-2">{label}</dt>
      <dd className="font-medium tabular-nums text-ink-1">{children}</dd>
    </div>
  );
}

function Solved({ count }: { count: number }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className="type-figure">{num(count)}</span>
      <span className="type-caption">solved</span>
    </p>
  );
}

function LeetCodeBody({ stats }: { stats: LeetCodeStats }) {
  const { solved, contest } = stats;
  const parts = [
    { label: "Easy", count: solved.easy, fill: "bg-positive" },
    { label: "Medium", count: solved.medium, fill: "bg-warn" },
    { label: "Hard", count: solved.hard, fill: "bg-danger" },
  ];
  return (
    <>
      <div className="space-y-3">
        <Solved count={solved.total} />
        <div aria-hidden className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-surface-subtle">
          {parts.map((p) => p.count > 0 && <span key={p.label} className={p.fill} style={{ flexGrow: p.count, flexBasis: 0 }} />)}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 type-caption">
          {parts.map((p) => (
            <li key={p.label} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-2 w-2 rounded-full ${p.fill}`} />
              {p.label} <span className="font-medium tabular-nums text-ink-1">{num(p.count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <dl className="divide-y divide-border-subtle">
        <Fact label="Contest rating">
          {contest ? num(contest.rating) : "No contests yet"}
          {contest?.topPercentage != null && <span className="font-normal text-ink-2"> · top {contest.topPercentage}%</span>}
        </Fact>
        {contest && <Fact label="Contests">{num(contest.attended)}</Fact>}
        {stats.ranking != null && <Fact label="Global rank">{num(stats.ranking)}</Fact>}
        {stats.activeDays != null && <Fact label="Active days, past year">{num(stats.activeDays)}</Fact>}
      </dl>
      <RatingChart history={stats.history} label="LeetCode contest rating" />
    </>
  );
}

function CodeforcesBody({ stats }: { stats: CodeforcesStats }) {
  return (
    <>
      <Solved count={stats.solved} />
      <dl className="divide-y divide-border-subtle">
        <Fact label="Rating">{stats.rating != null ? num(stats.rating) : "Unrated"}</Fact>
        {stats.rank && <Fact label="Rank"><span className="capitalize">{stats.rank}</span></Fact>}
        {stats.maxRating != null && <Fact label="Highest rating">{num(stats.maxRating)}</Fact>}
        <Fact label="Rated contests">{num(stats.history.length)}</Fact>
      </dl>
      <RatingChart history={stats.history} label="Codeforces rating" />
    </>
  );
}

function ProfileCell({ site, profile, updating }: { site: ProfileSite; profile: LinkedProfile | undefined; updating: boolean }) {
  const { name, profileUrl } = SITES[site];
  const Icon = ICONS[site];
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const busy = pending || refreshing || updating;
  const fieldId = `profile-${site.toLowerCase()}`;
  const showForm = !profile || editing;

  /** Closing starts over: a half-typed username shouldn't be waiting next time. */
  const closeForm = () => {
    setEditing(false);
    setValue("");
    setError(null);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setError(null);
    startTransition(async () => {
      try {
        const res = await linkProfile(site, value);
        if (res.error) return setError(res.error);
        closeForm();
      } catch {
        setError("Couldn't save that. Try again.");
      }
    });
  };

  const remove = () => {
    setError(null);
    startTransition(async () => {
      try {
        await unlinkProfile(site);
        closeForm();
      } catch {
        setError("Couldn't remove it. Try again.");
      }
    });
  };

  const refresh = () => {
    setError(null);
    startRefresh(async () => {
      const failed = await refreshProfiles(site).then((r) => r.failed.length > 0, () => true);
      if (failed) setError(`${name} didn't answer. These are the last numbers we have.`);
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-5 px-[var(--sheet-gutter)] py-8">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 type-heading">
          <Icon aria-hidden className="h-4 w-4 text-ink-2" /> {name}
        </h2>
        {profile && (
          <a
            href={profileUrl(profile.handle)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-1 text-[13px] font-medium text-ink-1 transition-colors duration-press ease-out hover:text-brand-ink"
          >
            <span className="truncate">@{profile.handle}</span>
            <ExternalLink aria-hidden className="h-3 w-3 shrink-0 opacity-60" />
          </a>
        )}
      </div>

      {showForm && (
        <form onSubmit={save} className="space-y-2">
          <label htmlFor={fieldId} className="block type-caption">
            {profile ? "New username" : `Your ${name} username. No login needed, and only you see this.`}
          </label>
          <div className="flex gap-2">
            <Input
              id={fieldId}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") closeForm();
              }}
              autoFocus={editing}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error != null}
              aria-describedby={error ? `${fieldId}-error` : undefined}
              placeholder="Username or profile link"
              className="max-w-xs"
            />
            <Button type="submit" variant="secondary" disabled={pending || !value.trim()}>
              {pending ? "Checking…" : profile ? "Save" : "Add"}
            </Button>
          </div>
        </form>
      )}
      {error && <p id={`${fieldId}-error`} role="alert" className="text-xs text-danger">{error}</p>}

      {profile?.site === "LEETCODE" && <LeetCodeBody stats={profile.stats} />}
      {profile?.site === "CODEFORCES" && <CodeforcesBody stats={profile.stats} />}

      {profile && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 type-caption">
          <span role="status" suppressHydrationWarning>{refreshing || updating ? "Updating…" : `Updated ${formatAgo(profile.fetchedAt)}`}</span>
          <span className="flex gap-4">
            <button type="button" className={textButton} disabled={busy} onClick={refresh}>Refresh</button>
            <button type="button" className={textButton} disabled={pending} onClick={() => (editing ? closeForm() : (setError(null), setEditing(true)))}>
              {editing ? "Cancel" : "Change username"}
            </button>
            <button type="button" className={textButton} disabled={pending} onClick={remove}>Remove</button>
          </span>
        </div>
      )}
    </div>
  );
}

/** LeetCode and Codeforces next to the user's own stats. Numbers older than half a day are read again on arrival. */
export function LinkedProfiles({ profiles }: { profiles: LinkedProfile[] }) {
  const [updating, startUpdate] = useTransition();
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || !profiles.some((p) => isStale(p.fetchedAt))) return;
    asked.current = true;
    startUpdate(async () => {
      // On its own it fails quietly: the last numbers and their date are still on screen.
      await refreshProfiles().catch(() => {});
    });
  }, [profiles]);

  return (
    <SheetSection flush>
      <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
        {(["LEETCODE", "CODEFORCES"] as const).map((site) => {
          const profile = profiles.find((p) => p.site === site);
          return <ProfileCell key={site} site={site} profile={profile} updating={updating && !!profile && isStale(profile.fetchedAt)} />;
        })}
      </div>
    </SheetSection>
  );
}
