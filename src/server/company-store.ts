import { isAdminConfigured, adminDb } from "@/lib/firebase-admin";
import { mapCompany, type CompanyDetails, defaultCompany } from "@/lib/company";

/** Company details for printed documents (server side; also used by the client's receipt link). */
export async function readCompanyDetails(): Promise<CompanyDetails> {
  if (!isAdminConfigured()) return defaultCompany;
  try {
    const snap = await adminDb().collection("settings").doc("company").get();
    return mapCompany(snap.exists ? snap.data() : undefined);
  } catch (error) {
    console.error("company details unavailable", error);
    return defaultCompany;
  }
}
