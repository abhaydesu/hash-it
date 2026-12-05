import { getCurrentUser } from "@/lib/auth";
import { getRevisionPage } from "@/lib/comeback";
import { ComebackChooser } from "@/components/comeback-chooser";
import { RevisionSessionClient } from "@/components/revision-session-client";
import { SheetSection } from "@/components/ui/sheet-section";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Revision session" };

// Loading UI lives in ./loading.tsx.
export default async function RevisionPage() {
  const user = await getCurrentUser();
  const data = await getRevisionPage(user.id);

  if (data.kind === "session") return <RevisionSessionClient session={data.session} />;

  return (
    <SheetSection innerClassName="py-6" last>
      <ComebackChooser
        variant={data.gapDays >= 7 ? "welcome" : "rusty"}
        gapDays={data.gapDays}
        long={data.long}
        overdueCount={data.overdueCount}
        stuckCount={data.stuckCount}
      />
    </SheetSection>
  );
}
