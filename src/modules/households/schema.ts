import { z } from "zod";
import { normalizeMobile, PHONE_MESSAGE } from "@/lib/phone";

/** Optional mobile number, saved as 10 digits. */
const mobile = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    const r = normalizeMobile(v);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: PHONE_MESSAGE });
      return z.NEVER;
    }
    return r.value;
  });

export const householdSchema = z.object({
  headName: z.string().trim().min(2, "Enter the head of household's name"),
  phone: mobile,
  altPhone: mobile,
  address: z.string().trim().min(2, "Enter the address"),
  areaId: z.string().min(1, "Choose an area"),
  notes: z.string().trim().optional(),
}).refine((h) => !h.phone || h.phone !== h.altPhone, { message: "Alternate phone is the same as the phone", path: ["altPhone"] });
