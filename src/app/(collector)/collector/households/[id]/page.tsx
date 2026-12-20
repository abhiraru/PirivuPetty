import Link from "next/link";
import { notFound } from "next/navigation";
import { CallButton } from "@/components/CallButton";
import { HouseholdWork } from "@/components/HouseholdWork";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { SheetTrigger } from "@/components/ui/Sheet";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { isPaidInFull } from "@/modules/collections/queries";
import { getHousehold } from "@/modules/households/queries";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("COLLECTOR");
  const { id } = await params;
  const h = await getHousehold(id);
  if (!h) notFound();
  const full = await isPaidInFull(id);
  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <Link href="/collector/households" className={btn("ghost", "sm", "-ml-3")}>
        <Icon name="back" />
        Back to households
      </Link>
      <PageHeader title={h.headName} subtitle={`${h.area.name} · ${h.address}${h.phone ? ` · ${h.phone}` : ""}`}>
        {h.phone && <div className="hidden md:block"><CallButton phone={h.phone} name={h.headName} /></div>}
      </PageHeader>
      <HouseholdWork user={user} householdId={id} />

      {/* Phones: primary payment sheet trigger + call action stay in thumb reach above BottomTabs. */}
      <div
        className="fixed inset-x-0 z-20 flex gap-2 border-t bg-card/95 px-4 py-2.5 backdrop-blur md:hidden print:hidden"
        style={{ bottom: "calc(3.6rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {full ? (
          <SheetTrigger eventId="edit-household" label="Edit details" icon="user" variant="secondary" className="flex-1" />
        ) : (
          <SheetTrigger eventId="record-payment" label="Record payment" icon="plus" className="flex-1" />
        )}
        {h.phone && <CallButton phone={h.phone} name={h.headName} />}
      </div>
    </div>
  );
}
