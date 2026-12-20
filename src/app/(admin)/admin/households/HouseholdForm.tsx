"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { saveHouseholdAction } from "@/modules/households/actions";

type Values = { id?: string; headName?: string; phone?: string | null; altPhone?: string | null; address?: string; areaId?: string; notes?: string | null };

export function HouseholdForm({
  areas,
  values = {},
  listHref,
  lockArea = false,
}: {
  areas: { id: string; name: string }[];
  values?: Values;
  listHref?: string;
  /** Collectors may correct details but not move a household to another area. */
  lockArea?: boolean;
}) {
  const [state, action, pending] = useActionState(saveHouseholdAction, {});
  return (
    <form action={action} className="card grid gap-4 p-5 sm:grid-cols-2">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <label className="text-xs font-semibold text-muted">
        Household head name <span className="text-bad">*</span>
        <input name="headName" placeholder="e.g. Sundaram Iyer" defaultValue={values.headName} required className="field mt-1" />
      </label>

      <label className="text-xs font-semibold text-muted">
        Area <span className="text-bad">*</span>
        <select name="areaId" defaultValue={values.areaId ?? ""} required disabled={lockArea} className="field mt-1">
          <option value="" disabled>Choose area</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        {lockArea && <input type="hidden" name="areaId" value={values.areaId} />}
        {lockArea && <span className="mt-1 block font-normal">Only the admin can move a household to another area.</span>}
      </label>

      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Address <span className="text-bad">*</span>
        <input name="address" placeholder="Door number, street name" defaultValue={values.address} required className="field mt-1" />
      </label>

      <label className="text-xs font-semibold text-muted">
        Phone <span className="font-normal">(optional)</span>
        <input name="phone" type="tel" inputMode="tel" placeholder="10-digit mobile number" defaultValue={values.phone ?? ""} className="field mt-1" />
      </label>

      <label className="text-xs font-semibold text-muted">
        Alternate phone <span className="font-normal">(optional)</span>
        <input name="altPhone" type="tel" inputMode="tel" placeholder="Secondary contact" defaultValue={values.altPhone ?? ""} className="field mt-1" />
      </label>

      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Notes <span className="font-normal">(optional)</span>
        <input name="notes" placeholder="Landmarks, preferred visit time..." defaultValue={values.notes ?? ""} className="field mt-1" />
      </label>

      <div className="flex flex-wrap items-center gap-3 pt-1 sm:col-span-2">
        <button disabled={pending} className="btn btn-primary w-full sm:w-auto">
          {pending ? <><span className="btn-spinner" />Saving...</> : <><Icon name={values.id ? "check" : "plus"} />{values.id ? "Save changes" : "Add household"}</>}
        </button>
      </div>

      {state.error && <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm font-medium text-bad sm:col-span-2">{state.error}</p>}
      {state.ok && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-good-bg px-3.5 py-2.5 text-sm font-medium text-good sm:col-span-2">
          <span>Household saved.</span>
          {listHref && (
            <Link href={listHref} className="font-bold underline">
              View households →
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
