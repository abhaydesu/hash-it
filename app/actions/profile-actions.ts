"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isStale, parseHandle, SITES } from "@/lib/linked-profiles";
import { fetchProfile } from "@/lib/linked-profiles-fetch";

const SiteSchema = z.enum(["LEETCODE", "CODEFORCES"]);

/** A click on Refresh this soon after the last read changes nothing, so it isn't sent on. */
const MIN_REFRESH_MS = 60_000;

/** Follow a public profile by username. Returns the message to show when it can't be read. */
export async function linkProfile(siteInput: string, input: string): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  const site = SiteSchema.parse(siteInput);
  const { name } = SITES[site];
  const wanted = parseHandle(site, z.string().max(300).parse(input));
  if (!wanted) return { error: `That doesn't look like a ${name} username.` };

  const found = await fetchProfile(site, wanted);
  if (!found.ok) {
    return {
      error: found.reason === "not_found" ? `No ${name} account called "${wanted}".` : `${name} didn't answer. Try again in a minute.`,
    };
  }
  const row = { handle: found.handle, data: found.stats, fetchedAt: new Date() };
  await prisma.linkedProfile.upsert({
    where: { userId_site: { userId: user.id, site } },
    update: row,
    create: { userId: user.id, site, ...row },
  });
  revalidatePath("/stats");
  return {};
}

export async function unlinkProfile(siteInput: string): Promise<void> {
  const user = await getCurrentUser();
  await prisma.linkedProfile.deleteMany({ where: { userId: user.id, site: SiteSchema.parse(siteInput) } });
  revalidatePath("/stats");
}

/**
 * Read the followed profiles again: the ones gone stale, or a single site when the user asks for it.
 * A site that doesn't answer keeps its last numbers. Returns the names of those sites.
 */
export async function refreshProfiles(siteInput?: string): Promise<{ failed: string[] }> {
  const user = await getCurrentUser();
  const site = SiteSchema.optional().parse(siteInput);
  const rows = await prisma.linkedProfile.findMany({ where: { userId: user.id, site } });
  const due = rows.filter((r) => (site ? Date.now() - r.fetchedAt.getTime() > MIN_REFRESH_MS : isStale(r.fetchedAt)));
  const results = await Promise.all(
    due.map(async (row) => {
      const found = await fetchProfile(row.site, row.handle);
      if (!found.ok) return SITES[row.site].name;
      // Matching on the handle keeps a slow read from overwriting a username changed meanwhile.
      await prisma.linkedProfile.updateMany({
        where: { userId: user.id, site: row.site, handle: row.handle },
        data: { handle: found.handle, data: found.stats, fetchedAt: new Date() },
      });
      return null;
    }),
  );
  if (results.some((r) => r === null)) revalidatePath("/stats");
  return { failed: results.filter((r): r is string => r !== null) };
}
