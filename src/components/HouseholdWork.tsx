import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import type { SessionUser } from "@/lib/permissions";
import { listCollectors } from "@/modules/areas/queries";
import { assignedAreaIds, canViewArea } from "@/modules/collections/access";
import { getLedger } from "@/modules/collections/queries";
import { getActiveFestival } from "@/modules/festivals/queries";
import { statusOf } from "@/modules/reports/data";
import { HouseholdForm } from "@/app/(admin)/admin/households/HouseholdForm";
import { listAreasWithCounts } from "@/modules/areas/queries";
import { CollectionForm, PledgeForm, VoidForm } from "./CollectionForms";
import { DeleteHousehold } from "./DeleteHousehold";
import { ReceiptPanel } from "./ReceiptPanel";
import { ProgressBar } from "./ui/ProgressBar";
import { Sheet } from "./ui/Sheet";
import { StatusChip } from "./ui/StatusChip";

const MODE = { CASH: "Cash", CHEQUE: "Cheque", ONLINE: "Online" } as const;

/** Pledge, payments and history for one household in the active festival. Respects read-only mode for President. */
export async function HouseholdWork({
  user,
  householdId,
  readOnly = user.role === "PRESIDENT",
}: {
  user: SessionUser;
  householdId: string;
  readOnly?: boolean;
}) {
  const festival = await getActiveFestival();
  if (!festival) {
    return (
      <div className="card p-5">
        <p className="text-sm text-muted">No active festival, so pledges and payments are closed.</p>
      </div>
    );
  }
  const ledger = await getLedger(householdId, festival.id, festival.year);
  if (!ledger) return null;
  const { household, pledge, paid, balance, payments, earlier } = ledger;

  const areas = user.role === "COLLECTOR" ? await assignedAreaIds(festival.id, user.id) : [];
  if (!canViewArea(user, household.areaId, areas)) {
    return (
      <div className="card border-bad/30 bg-bad-bg p-5">
        <p className="text-sm font-semibold text-bad">This household is not in your area.</p>
      </div>
    );
  }

  const canVoid = !readOnly && (user.role === "ADMIN" || user.role === "TREASURER");
  const collectors = !readOnly && canVoid ? await listCollectors() : undefined;
  const assigned =
    !readOnly && canVoid
      ? (await db.areaAssignment.findFirst({ where: { festivalId: festival.id, areaId: household.areaId } }))?.collectorId
      : undefined;

  const status = statusOf(pledge?.amount ?? null, paid);
  const paidInFull = !!pledge && pledge.amount > 0 && paid >= pledge.amount;
  const canEdit = !readOnly && (user.role === "ADMIN" || user.role === "COLLECTOR");
  const areaChoices = canEdit ? (user.role === "ADMIN" ? await listAreasWithCounts() : [{ id: household.area.id, name: household.area.name }]) : [];

  return (
    <div className="space-y-5">
      {/* Household Festival Ledger Summary + Optional Record Payment Sheet Trigger */}
      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-extrabold">{festival.name}</h2>
            <StatusChip status={status} />
            {readOnly && (
              <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                Read-only
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Sheet
              triggerLabel="Edit details"
              triggerIcon="user"
              triggerVariant="secondary"
              eventId="edit-household"
              title={`Edit · ${household.headName}`}
              subtitle="Fix the name, phone or address. Receipts already issued are not changed."
            >
              <HouseholdForm
                areas={areaChoices}
                lockArea={user.role === "COLLECTOR"}
                values={{ id: household.id, headName: household.headName, phone: household.phone, altPhone: household.altPhone, address: household.address, areaId: household.areaId, notes: household.notes }}
              />
              {payments.length === 0 && earlier.length === 0 && (
                <div className="mt-4">
                  <DeleteHousehold
                    id={household.id}
                    name={household.headName}
                    promise={pledge && pledge.amount > 0 ? formatINR(pledge.amount) : null}
                    listHref={user.role === "ADMIN" ? "/admin/households" : "/collector/households"}
                  />
                </div>
              )}
            </Sheet>
          )}
          {!readOnly && !paidInFull && (
            <Sheet
              triggerLabel="Record payment"
              triggerIcon="plus"
              triggerClassName={user.role === "COLLECTOR" ? "hidden md:inline-flex" : ""}
              openOnHash="#record-payment"
              eventId="record-payment"
              title={`Record payment · ${household.headName}`}
              subtitle={balance > 0 ? `${household.area.name} · Balance due: ${formatINR(balance)}` : `${household.area.name} · No pending balance`}
            >
              <CollectionForm
                householdId={household.id}
                balance={balance}
                collectors={collectors}
                defaultCollectorId={assigned}
              />
            </Sheet>
          )}
          </div>
        </div>
        {!readOnly && paidInFull && (
          <p className="rounded-xl bg-good-bg px-3.5 py-2.5 text-xs font-medium text-good">
            Paid in full. To take more, raise the promise below first.
          </p>
        )}

        <dl className="grid grid-cols-3 gap-3 rounded-2xl bg-subtle p-3.5 text-sm">
          <div>
            <dt className="text-xs font-semibold text-muted">Promised</dt>
            <dd className="mt-0.5 text-base font-extrabold tabular-nums">{pledge ? formatINR(pledge.amount) : "Not set"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted">Paid</dt>
            <dd className="mt-0.5 text-base font-extrabold tabular-nums text-good">{formatINR(paid)}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted">Still to pay</dt>
            <dd className={`mt-0.5 text-base font-extrabold tabular-nums ${balance > 0 ? "text-warn" : "text-good"}`}>
              {formatINR(balance)}
            </dd>
          </div>
        </dl>

        <ProgressBar paid={paid} pledged={pledge?.amount ?? null} label="Household payment progress" />

        <ReceiptPanel householdId={household.id} festivalId={festival.id} canShare={!readOnly} />

        {readOnly && pledge?.note && (
          <p className="rounded-xl bg-subtle px-3.5 py-2 text-xs text-muted">
            <span className="font-semibold text-fg">Promise note:</span> {pledge.note}
          </p>
        )}
      </section>

      {/* Promise Editor (hidden in read-only mode) */}
      {!readOnly && (
        <section className="card p-5">
          <h3 className="mb-3 text-sm font-extrabold">Promise for this year</h3>
          <PledgeForm householdId={household.id} current={pledge?.amount ?? null} note={pledge?.note} />
        </section>
      )}

      {/* Payments This Year */}
      <section id="record-payment" className="card scroll-mt-24 overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h3 className="text-sm font-extrabold">Payments this year</h3>
        </div>
        {payments.length === 0 ? (
          <p className="p-5 text-sm text-muted">No payments recorded yet for {festival.name}.</p>
        ) : (
          <ul className="divide-y text-sm">
            {payments.map((p) => {
              const voided = p.status === "VOIDED";
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-extrabold tabular-nums ${voided ? "text-muted line-through" : "text-fg"}`}>
                        {formatINR(p.amount)}
                      </span>
                      <span className="rounded-full bg-subtle-2 px-2 py-0.5 text-[11px] font-bold text-muted">{MODE[p.mode]}</span>
                      {voided && <StatusChip status="Voided" />}
                    </div>
                    <p className="text-xs text-muted">
                      {p.collectedOn.toLocaleDateString("en-IN")}
                      {p.txnId && ` · ID ${p.txnId}`}
                      {p.chequeNo && ` · cheque ${p.chequeNo}${p.chequeBank ? ` (${p.chequeBank})` : ""}`}
                      {p.collector && ` · ${p.collector.name}`}
                    </p>
                  </div>
                  {voided ? (
                    <span className="text-xs font-medium text-bad">Reason: {p.voidReason}</span>
                  ) : (
                    canVoid && <VoidForm id={p.id} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Earlier Years */}
      <section className="space-y-3">
        <h3 className="text-sm font-extrabold">Earlier years</h3>
        {earlier.length === 0 ? (
          <div className="card p-5">
            <p className="text-sm text-muted">No earlier festivals on record.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {earlier.map((y) => (
              <div key={y.year} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-subtle px-4 py-3">
                  <span className="text-sm font-extrabold">{y.year}</span>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {y.pledge !== null && <span className="text-muted">Promised {formatINR(y.pledge)}</span>}
                    {y.paid > 0 ? (
                      <StatusChip status="Paid in full" label={`Paid ${formatINR(y.paid)}`} />
                    ) : (
                      <StatusChip status="No promise yet" label="Did not give" />
                    )}
                  </div>
                </div>
                {y.payments.length > 0 && (
                  <ul className="divide-y text-xs">
                    {y.payments.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                        <span className="font-bold tabular-nums">{formatINR(p.amount)} · {MODE[p.mode]}</span>
                        <span className="text-muted">
                          {p.imported ? "From imported records" : p.collectedOn.toLocaleDateString("en-IN")}
                          {p.txnId && ` · ID ${p.txnId}`}
                          {p.chequeNo && ` · cheque ${p.chequeNo}`}
                          {p.collector && ` · ${p.collector.name}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
