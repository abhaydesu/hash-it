import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runInTestTransaction } from "@/tests/helpers/test-db";
import { createTestUser } from "@/tests/helpers/factories";
import { setTestUser } from "@/tests/helpers/auth-helper";

const fetchProfile = vi.hoisted(() => vi.fn());
vi.mock("@/lib/linked-profiles-fetch", () => ({ fetchProfile }));

import StatsPage from "@/app/stats/page";
import { linkProfile, refreshProfiles, unlinkProfile } from "@/app/actions/profile-actions";

const stats = (solved: number) => ({ solved, rating: null, maxRating: null, rank: null, history: [] });
const OLD = new Date("2020-01-01T00:00:00Z");

afterEach(() => fetchProfile.mockReset());

describe("linked profiles", () => {
  it("turns away anyone signed out, and usernames that can't be real, without calling the site", async () => {
    setTestUser(null);
    await expect(linkProfile("CODEFORCES", "tourist")).rejects.toThrow(/unauthorized/i);
    await expect(unlinkProfile("CODEFORCES")).rejects.toThrow(/unauthorized/i);
    await expect(refreshProfiles()).rejects.toThrow(/unauthorized/i);

    setTestUser({ id: "nobody" });
    expect((await linkProfile("LEETCODE", "two words")).error).toContain("doesn't look like a LeetCode username");
    await expect(linkProfile("GFG", "x")).rejects.toThrow();
    expect(fetchProfile).not.toHaveBeenCalled();

    fetchProfile.mockResolvedValue({ ok: false, reason: "unavailable" });
    expect((await linkProfile("LEETCODE", "lee215")).error).toContain("didn't answer");
  });

  it("gives the Stats page only the signed-in user's profiles", async () => {
    vi.stubGlobal("React", React); // the page relies on Next's automatic JSX
    await runInTestTransaction(async (tx) => {
      const [a, b] = [await createTestUser({}, tx), await createTestUser({}, tx)];
      await tx.linkedProfile.createMany({
        data: [
          { userId: a.id, site: "CODEFORCES", handle: "mine", data: stats(3), fetchedAt: OLD },
          { userId: a.id, site: "LEETCODE", handle: "unreadable", data: {}, fetchedAt: OLD },
          { userId: b.id, site: "CODEFORCES", handle: "theirs", data: stats(4), fetchedAt: OLD },
        ],
      });
      setTestUser(a);
      const page = await StatsPage();
      expect(page.props.profiles).toEqual([{ site: "CODEFORCES", handle: "mine", stats: stats(3), fetchedAt: OLD.toISOString() }]);
    });
    vi.unstubAllGlobals();
  });

  it("saves the site's own spelling, keeps users apart, and stores nothing on failure", async () => {
    await runInTestTransaction(async (tx) => {
      const [a, b] = [await createTestUser({}, tx), await createTestUser({}, tx)];
      fetchProfile.mockResolvedValue({ ok: true, handle: "Tourist", stats: stats(5) });
      setTestUser(b);
      await linkProfile("CODEFORCES", "tourist");
      setTestUser(a);
      expect(await linkProfile("CODEFORCES", "https://codeforces.com/profile/tourist")).toEqual({});
      expect(fetchProfile).toHaveBeenLastCalledWith("CODEFORCES", "tourist");

      fetchProfile.mockResolvedValue({ ok: false, reason: "not_found" });
      expect((await linkProfile("CODEFORCES", "nobody")).error).toContain("nobody");
      expect(await tx.linkedProfile.findMany({ where: { userId: a.id } })).toMatchObject([{ handle: "Tourist", data: { solved: 5 } }]);

      await unlinkProfile("CODEFORCES");
      expect(await tx.linkedProfile.count({ where: { userId: a.id } })).toBe(0);
      expect(await tx.linkedProfile.count({ where: { userId: b.id } })).toBe(1);
    });
  });

  it("refreshes only what's old, and keeps the last numbers when a site doesn't answer", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      await tx.linkedProfile.createMany({
        data: [
          { userId: user.id, site: "CODEFORCES", handle: "tourist", data: stats(1), fetchedAt: OLD },
          { userId: user.id, site: "LEETCODE", handle: "lee215", data: {}, fetchedAt: new Date() },
        ],
      });
      fetchProfile.mockResolvedValue({ ok: false, reason: "unavailable" });
      expect(await refreshProfiles()).toEqual({ failed: ["Codeforces"] });
      const where = { userId_site: { userId: user.id, site: "CODEFORCES" as const } };
      expect(await tx.linkedProfile.findUnique({ where })).toMatchObject({ data: { solved: 1 }, fetchedAt: OLD });

      fetchProfile.mockResolvedValue({ ok: true, handle: "tourist", stats: stats(2) });
      expect(await refreshProfiles()).toEqual({ failed: [] });
      expect(await tx.linkedProfile.findUnique({ where })).toMatchObject({ data: { solved: 2 } });
      // Just read, so asking again right away sends nothing.
      fetchProfile.mockClear();
      await refreshProfiles("CODEFORCES");
      expect(fetchProfile).not.toHaveBeenCalled();
      // A few minutes later it reads that site only.
      await tx.linkedProfile.updateMany({ where: { userId: user.id }, data: { fetchedAt: new Date(Date.now() - 300_000) } });
      await refreshProfiles("CODEFORCES");
      expect(fetchProfile.mock.calls).toEqual([["CODEFORCES", "tourist"]]);
    });
  });

  it("doesn't overwrite a username changed while the old one was being read", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      await tx.linkedProfile.create({ data: { userId: user.id, site: "CODEFORCES", handle: "tourist", data: stats(1), fetchedAt: OLD } });
      fetchProfile.mockImplementation(async () => {
        await tx.linkedProfile.updateMany({ where: { userId: user.id }, data: { handle: "Um_nik", data: stats(9) } });
        return { ok: true, handle: "tourist", stats: stats(2) };
      });
      await refreshProfiles();
      expect(await tx.linkedProfile.findMany({ where: { userId: user.id } })).toMatchObject([{ handle: "Um_nik", data: { solved: 9 } }]);
    });
  });
});
