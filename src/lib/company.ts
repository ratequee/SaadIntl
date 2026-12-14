/*
 * Company details printed on quotations, contracts and receipt vouchers.
 * Every value can be set per deployment with a NEXT_PUBLIC_COMPANY_* variable (see env.example);
 * the defaults are the details published on the public website.
 */

function value(configured: string | undefined, fallback: string) {
  return configured?.trim() || fallback;
}

export const company = {
  /** Short trade name used in letterhead footers */
  brand: "SAAD INTERNATIONAL",
  nameEn: "SAAD INTERNATIONAL PROJECTS W.L.L.",
  nameAr: "سعد الدولية للمشاريع ذ.م.م.",
  web: value(process.env.NEXT_PUBLIC_COMPANY_WEB, "www.sipqa.com"),
  email: value(process.env.NEXT_PUBLIC_COMPANY_EMAIL, "saad@rateq.qa"),
  phone: value(process.env.NEXT_PUBLIC_COMPANY_PHONE, "+974 3377 4448"),
  cr: value(process.env.NEXT_PUBLIC_COMPANY_CR, ""),
  addressEn: value(process.env.NEXT_PUBLIC_COMPANY_ADDRESS_EN, "Doha"),
  addressAr: value(process.env.NEXT_PUBLIC_COMPANY_ADDRESS_AR, "الدوحة"),
  cityEn: value(process.env.NEXT_PUBLIC_COMPANY_CITY_EN, "Doha, Qatar"),
  cityAr: value(process.env.NEXT_PUBLIC_COMPANY_CITY_AR, "الدوحة – قطر"),
  officeEn: value(process.env.NEXT_PUBLIC_COMPANY_OFFICE_EN, ""),
  officeAr: value(process.env.NEXT_PUBLIC_COMPANY_OFFICE_AR, ""),
  representativeAr: value(process.env.NEXT_PUBLIC_COMPANY_REPRESENTATIVE_AR, ""),
  representativeRoleEn: value(process.env.NEXT_PUBLIC_COMPANY_REPRESENTATIVE_ROLE_EN, "Owner of the company, authorized to sign"),
  representativeRoleAr: value(process.env.NEXT_PUBLIC_COMPANY_REPRESENTATIVE_ROLE_AR, "بصفته مالك الشركة والمخول بالتوقيع"),
};

/** Phone number without the country code and spaces, as printed on the letterheads ("33774448"). */
export function localPhone(phone: string) {
  return phone.replace(/^\+?974/, "").replace(/\D/g, "");
}
