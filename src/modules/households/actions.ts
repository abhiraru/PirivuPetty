"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { FormState } from "@/modules/users/actions";
import { householdSchema } from "./schema";
import { createHousehold, deleteHousehold, setHouseholdActive, updateHousehold } from "./service";

export async function saveHouseholdAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  // Admins and collectors may add and edit; a collector is limited to their own areas in the service.
  const user = await requireRole("ADMIN", "COLLECTOR");
  const parsed = householdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    if (id) await updateHousehold(user, id, parsed.data);
    else await createHousehold(user, parsed.data);
  } catch (e) {
    return { error: (e as Error).message };
  }
  for (const p of ["/admin", "/collector", "/treasurer"]) revalidatePath(p, "layout");
  // Go to the list from the server: refreshing the page the household was on would show "not found" first.
  redirect(user.role === "ADMIN" ? "/admin/households" : "/collector/households");
}

export async function toggleHouseholdAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  await setHouseholdActive(admin.id, String(formData.get("id")), formData.get("active") === "true");
  revalidatePath("/admin/households");
}

export async function deleteHouseholdAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN", "COLLECTOR");
  try {
    await deleteHousehold(user, String(formData.get("id") ?? ""));
  } catch (e) {
    return { error: (e as Error).message };
  }
  for (const p of ["/admin", "/collector", "/treasurer"]) revalidatePath(p, "layout");
  // Go to the list from the server: refreshing the page the household was on would show "not found" first.
  redirect(user.role === "ADMIN" ? "/admin/households" : "/collector/households");
}
