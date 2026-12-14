"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth-provider";
import { useCompany } from "@/components/company-provider";
import { Icon } from "@/components/icon";
import { COMPANY_MAX, companyProblems, requiredCompanyFields, type CompanyDetails, type CompanyField } from "@/lib/company";
import { saveCompanyDetails } from "@/server/company";

/*
 * Settings card (Super Admin): the company details printed on quotations, contracts and
 * receipt vouchers. Saved to settings/company.
 */

/** Rows of the form: a single field, or an English / Arabic pair. */
const rows: { label: string; en: CompanyField; ar?: CompanyField; hint?: string }[] = [
  { label: "co.name", en: "nameEn", ar: "nameAr" },
  { label: "co.brand", en: "brand", hint: "co.brandHint" },
  { label: "co.cr", en: "cr" },
  { label: "co.phone", en: "phone" },
  { label: "co.email", en: "email" },
  { label: "co.web", en: "web" },
  { label: "co.address", en: "addressEn", ar: "addressAr" },
  { label: "co.city", en: "cityEn", ar: "cityAr" },
  { label: "co.office", en: "officeEn", ar: "officeAr" },
  { label: "co.representative", en: "representativeEn", ar: "representativeAr" },
  { label: "co.representativeRole", en: "representativeRoleEn", ar: "representativeRoleAr" },
];

export function CompanyCard({ onSaved }: { onSaved: () => void }) {
  const t = useTranslations();
  const { profile, getToken } = useAuth();
  const { company, ready, replace } = useCompany();
  const [form, setForm] = useState<CompanyDetails>(company);
  const [errors, setErrors] = useState<Partial<Record<CompanyField, string>>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // Show the stored details once they arrive
  useEffect(() => {
    if (ready) setForm(company);
  }, [company, ready]);

  if (profile?.role !== "superAdmin") return null;

  function set(field: CompanyField, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function save() {
    const problems = companyProblems(form);
    setErrors(problems);
    setError("");
    if (Object.keys(problems).length > 0) return;
    setPending(true);
    const result = await saveCompanyDetails(await getToken(), form);
    setPending(false);
    if (!result.ok) {
      setError(t(result.error));
      return;
    }
    const saved = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])) as CompanyDetails;
    replace(saved);
    setForm(saved);
    onSaved();
  }

  function input(field: CompanyField, lang: "en" | "ar") {
    const id = `co-${field}`;
    const required = requiredCompanyFields.includes(field);
    return (
      <div className="field" key={field}>
        <label htmlFor={id}>
          <span>{lang === "ar" ? `${t("co.arabic")}${required ? " *" : ""}` : `${t("co.english")}${required ? " *" : ""}`}</span>
        </label>
        <input
          id={id}
          className="input"
          dir={lang === "ar" ? "rtl" : "ltr"}
          lang={lang}
          maxLength={COMPANY_MAX}
          value={form[field]}
          aria-invalid={errors[field] ? true : undefined}
          aria-describedby={errors[field] ? `${id}-error` : undefined}
          onChange={(event) => set(field, event.target.value)}
        />
        {errors[field] ? <small id={`${id}-error`} style={{ color: "var(--danger)" }}>{t(errors[field])}</small> : null}
      </div>
    );
  }

  function single(field: CompanyField) {
    const id = `co-${field}`;
    const required = requiredCompanyFields.includes(field);
    const row = rows.find((item) => item.en === field);
    return (
      <div className="field" key={field}>
        <label htmlFor={id}><span>{t(row?.label ?? "")}{required ? " *" : ""}</span></label>
        <input
          id={id}
          className="input"
          dir="ltr"
          maxLength={COMPANY_MAX}
          type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
          value={form[field]}
          aria-invalid={errors[field] ? true : undefined}
          aria-describedby={errors[field] ? `${id}-error` : row?.hint ? `${id}-hint` : undefined}
          onChange={(event) => set(field, event.target.value)}
        />
        {errors[field] ? <small id={`${id}-error`} style={{ color: "var(--danger)" }}>{t(errors[field])}</small> : row?.hint ? <small id={`${id}-hint`} className="muted">{t(row.hint)}</small> : null}
      </div>
    );
  }

  return (
    <div className="card stack">
      <div className="between">
        <div>
          <h3 className="card-title">{t("co.title")}</h3>
          <small className="muted">{t("co.intro")}</small>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => void save()} disabled={pending || !ready}>
          <Icon name="check" />
          {pending ? t("common.loading") : t("co.save")}
        </button>
      </div>
      {error ? <p role="alert" style={{ color: "var(--danger)", margin: 0 }}>{error}</p> : null}
      {!ready ? <small className="muted">{t("common.loading")}</small> : (
        <div className="stack">
          <div className="form-grid form-grid--2">
            {rows.filter((row) => !row.ar).map((row) => single(row.en))}
          </div>
          {rows.filter((row) => row.ar).map((row) => (
            <fieldset key={row.label} className="stack stack--sm" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="muted" style={{ fontWeight: 600, marginBottom: 6 }}>{t(row.label)}</legend>
              <div className="form-grid form-grid--2">
                {input(row.en, "en")}
                {row.ar ? input(row.ar, "ar") : null}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
