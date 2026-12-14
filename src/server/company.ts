"use server";

import { FieldValue } from "firebase-admin/firestore";
import { companyFields, companyProblems, type CompanyDetails } from "@/lib/company";
import type { ActionResult } from "@/lib/directory";
import { adminDb } from "@/lib/firebase-admin";
import { readCompanyDetails } from "@/server/company-store";
import { actor, audit } from "@/server/session";

/** Company details for the documents a signed-in member prints (quotations, contracts, receipts). */
export async function companyDetails(idToken: string): Promise<{ ok: true; details: CompanyDetails } | { ok: false; error: string }> {
  const who = await actor(idToken);
  if ("error" in who) return { ok: false, error: who.error };
  return { ok: true, details: await readCompanyDetails() };
}

/** Saves Settings > Company details. Super Admin only. */
export async function saveCompanyDetails(idToken: string, input: CompanyDetails): Promise<ActionResult> {
  try {
    const who = await actor(idToken);
    if ("error" in who) return { ok: false, error: who.error };
    if (who.role !== "superAdmin") return { ok: false, error: "us.forbidden" };
    const clean = {} as CompanyDetails;
    for (const field of companyFields) {
      clean[field] = typeof input?.[field] === "string" ? input[field].trim() : "";
    }
    if (Object.keys(companyProblems(clean)).length > 0) return { ok: false, error: "co.invalid" };
    await adminDb()
      .collection("settings")
      .doc("company")
      .set({ ...clean, updatedAt: FieldValue.serverTimestamp(), updatedBy: who.uid });
    await audit("settings.company", who.uid, "company", "saved");
    return { ok: true };
  } catch {
    return { ok: false, error: "auth.failed" };
  }
}
