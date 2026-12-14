/*
 * Company details printed on quotations, contracts and receipt vouchers.
 * Stored in Firestore at settings/company and edited by a Super Admin in Settings > Company details.
 * Until they are saved, the details published on the website are used (and the rest stay blank).
 */

export const companyFields = [
  "nameEn",
  "nameAr",
  "brand",
  "cr",
  "phone",
  "email",
  "web",
  "addressEn",
  "addressAr",
  "cityEn",
  "cityAr",
  "officeEn",
  "officeAr",
  "representativeEn",
  "representativeAr",
  "representativeRoleEn",
  "representativeRoleAr",
] as const;

export type CompanyField = (typeof companyFields)[number];
export type CompanyDetails = Record<CompanyField, string>;

/** Fields that must not be empty when saving. */
export const requiredCompanyFields: CompanyField[] = ["nameEn", "nameAr", "brand", "phone", "email"];

export const COMPANY_MAX = 160;

export const defaultCompany: CompanyDetails = {
  nameEn: "SAAD INTERNATIONAL PROJECTS W.L.L.",
  nameAr: "سعد الدولية للمشاريع ذ.م.م.",
  brand: "SAAD INTERNATIONAL",
  cr: "",
  phone: "+974 3377 4448",
  email: "saad@rateq.qa",
  web: "www.sipqa.com",
  addressEn: "",
  addressAr: "",
  cityEn: "Doha, Qatar",
  cityAr: "الدوحة – قطر",
  officeEn: "",
  officeAr: "",
  representativeEn: "",
  representativeAr: "",
  representativeRoleEn: "Owner of the company, authorized to sign",
  representativeRoleAr: "بصفته مالك الشركة والمخول بالتوقيع",
};

/** Stored document -> details; missing fields fall back to the defaults. */
export function mapCompany(data: Record<string, unknown> | undefined): CompanyDetails {
  const details = { ...defaultCompany };
  if (!data) return details;
  for (const field of companyFields) {
    const value = data[field];
    if (typeof value === "string") details[field] = value;
  }
  return details;
}

/** Field problems as message keys; the server applies the same checks. */
export function companyProblems(input: CompanyDetails): Partial<Record<CompanyField, string>> {
  const problems: Partial<Record<CompanyField, string>> = {};
  for (const field of companyFields) {
    const value = typeof input[field] === "string" ? input[field].trim() : "";
    if (value.length > COMPANY_MAX) problems[field] = "co.tooLong";
    else if (!value && requiredCompanyFields.includes(field)) problems[field] = "co.required";
  }
  if (input.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) problems.email = "co.badEmail";
  if (input.phone?.trim() && !/^[0-9+\s()-]{6,20}$/.test(input.phone.trim())) problems.phone = "co.badPhone";
  if (input.cr?.trim() && !/^[0-9A-Za-z/-]{1,20}$/.test(input.cr.trim())) problems.cr = "co.badCr";
  return problems;
}

/** Phone number without the country code and spaces, as printed on the letterheads ("33774448"). */
export function localPhone(phone: string) {
  return phone.replace(/^\+?974/, "").replace(/\D/g, "");
}

/** Letterhead of the quotation and contract documents. */
export function letterheadFrom(company: CompanyDetails) {
  return {
    brand: company.brand,
    company: company.nameEn,
    companyAr: company.nameAr,
    web: company.web,
    email: company.email,
    cr: company.cr,
    mobile: localPhone(company.phone),
    addressEn: company.addressEn,
    addressAr: company.addressAr,
    cityEn: company.cityEn,
    cityAr: company.cityAr,
    officeEn: company.officeEn,
    officeAr: company.officeAr,
    representativeEn: company.representativeEn,
    representativeAr: company.representativeAr,
    representativeRoleEn: company.representativeRoleEn,
    representativeRoleAr: company.representativeRoleAr,
  };
}

export type Letterhead = ReturnType<typeof letterheadFrom>;
