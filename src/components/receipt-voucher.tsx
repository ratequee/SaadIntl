/*
 * Cash / cheque receipt voucher, laid out to match the company's reference
 * receipt voucher (842 x 595 pt, landscape): logo letterhead, gradient rule,
 * bilingual label rows with dotted lines, payment method boxes, three signature
 * lines and the dark address band. Measurements are in points. Styles: .rv in system.css.
 * Used in the system (accounting) and on the client's shared link.
 */
import { BrandLogo } from "@/components/brand-logo";
import type { CompanyDetails } from "@/lib/company";
import type { Receipt, ReceiptMethod } from "@/lib/accounting";
import { amountWordsAr, amountWordsEn } from "@/lib/amount-words";

/** Company lines on the voucher, from Settings > Company details. */
function voucherCompany(company: CompanyDetails) {
  return {
    nameEn: company.nameEn.replace(/\s*W\.?L\.?L\.?$/i, ""),
    suffixEn: /W\.?L\.?L\.?$/i.test(company.nameEn) ? "W.L.L." : "",
    nameAr: company.nameAr,
    addressAr: [company.officeAr, company.addressAr, company.cityAr].filter(Boolean).join("، "),
    footer: [
      [company.officeEn, company.addressEn, company.cityEn].filter(Boolean).join(", "),
      company.phone ? `Tel / WhatsApp: ${company.phone}` : "",
      company.email,
      company.web,
      company.cr ? `C.R. No. ${company.cr}` : "",
    ].filter(Boolean),
  };
}

const methods: { id: ReceiptMethod; en: string; ar: string }[] = [
  { id: "cash", en: "Cash", ar: "نقداً" },
  { id: "cheque", en: "Cheque", ar: "شيك" },
  { id: "transfer", en: "Bank transfer", ar: "تحويل بنكي" },
];

function money(amount: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(amount);
}

/** 2026-11-21 -> 21/11/2026 */
function dmy(day: string) {
  const [y, m, d] = day.split("-");
  return y && m && d ? `${d}/${m}/${y}` : "";
}

function Line({ en, ar, valueEn, valueAr, small = false }: { en?: string; ar?: string; valueEn?: string; valueAr?: string; small?: boolean }) {
  return (
    <div className="rv-line">
      {en ? <span className="rv-line__label">{en}</span> : null}
      <span className={`rv-line__value${small ? " rv-line__value--small" : ""}`}>
        <bdi className="rv-en">{valueEn}</bdi>
        <bdi className="rv-ar" dir="rtl" lang="ar">{valueAr}</bdi>
      </span>
      {ar ? <span className="rv-line__label rv-ar" dir="rtl" lang="ar">{ar}</span> : null}
    </div>
  );
}

export function ReceiptVoucher({ receipt, company, invoiceNumber = "" }: { receipt: Receipt; company: CompanyDetails; invoiceNumber?: string }) {
  const details = voucherCompany(company);
  const projectEn = [receipt.projectEn && `Project: ${receipt.projectEn}`, invoiceNumber && `Invoice ${invoiceNumber}`].filter(Boolean).join(" · ");
  const projectAr = [receipt.projectAr && `المشروع: ${receipt.projectAr}`, invoiceNumber && `فاتورة ${invoiceNumber}`].filter(Boolean).join(" · ");
  return (
    <article className="rv" dir="ltr" lang="en">
      <div className="rv-stripes" aria-hidden="true"><i /><i /><i /><i /><i /></div>

      <header className="rv-head">
        <BrandLogo className="rv-logo" title={company.nameEn} />
        <div className="rv-company">
          <b>{details.nameEn}</b>
          <small>{details.suffixEn}</small>
        </div>
        <div className="rv-company rv-company--ar" dir="rtl" lang="ar">
          <b>{details.nameAr}</b>
          <small>{details.addressAr}</small>
        </div>
      </header>
      <hr className="rv-rule" />

      <div className="rv-title">
        <h2 dir="rtl" lang="ar">سند قبض نقداً / شيك</h2>
        <p>CASH / CHEQUE RECEIPT VOUCHER</p>
      </div>

      <div className="rv-top">
        <div className="rv-pair rv-pair--no">
          <span className="rv-ar" lang="ar">الرقم</span>
          <b>No.</b>
        </div>
        <div className="rv-box rv-box--no"><bdi>{receipt.number}</bdi></div>
        <div className="rv-pair rv-pair--amount">
          <span className="rv-ar" lang="ar">المبلغ</span>
          <b>Amount</b>
        </div>
        <div className="rv-amount">
          <span className="rv-amount__unit rv-amount__unit--qr"><bdi>QR</bdi> <bdi lang="ar">ريال</bdi></span>
          <span className="rv-amount__unit rv-amount__unit--dh"><bdi>Dh.</bdi> <bdi lang="ar">درهم</bdi></span>
          <div className="rv-box rv-box--amount">
            <span>{money(receipt.amount)}</span>
            <span>00</span>
          </div>
        </div>
        <div className="rv-date">
          <b>Date</b>
          <span className="rv-date__value">{dmy(receipt.receivedOn)}</span>
          <span className="rv-ar" dir="rtl" lang="ar">التاريخ</span>
        </div>
      </div>

      <div className="rv-lines">
        <Line en="Received from Mr. / M/s." ar="استلمت من السيد / السادة" valueEn={receipt.payerEn} valueAr={receipt.payerAr} />
        <Line en="The sum of QR" ar="مبلغ وقدره" valueEn={amountWordsEn(receipt.amount)} valueAr={amountWordsAr(receipt.amount)} small />
        <Line en="Cheque / Transfer No." ar="رقم الشيك / التحويل" valueEn={receipt.method === "cash" ? "" : receipt.reference} />
        <Line en="Bank" ar="البنك" valueEn={receipt.method === "cash" ? "" : receipt.bank} />
        <Line en="Being for" ar="وذلك عن" valueEn={receipt.purposeEn} valueAr={receipt.purposeAr} />
        <Line valueEn={projectEn} valueAr={projectAr} small />
      </div>

      <div className="rv-methods">
        <div className="rv-methods__label"><b>Payment method</b><span lang="ar">طريقة الدفع</span></div>
        {methods.map((method) => (
          <div key={method.id} className={`rv-check rv-check--${method.id}`}>
            <i className={receipt.method === method.id ? "is-on" : undefined} aria-label={receipt.method === method.id ? "selected" : undefined}>
              {receipt.method === method.id ? <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 6.3l2.3 2.3 4.6-5" /></svg> : null}
            </i>
            <span>{method.en}</span>
            <span lang="ar">{method.ar}</span>
          </div>
        ))}
      </div>

      <div className="rv-signs">
        {[
          ["توقيع المستلم", "Receiver’s signature"],
          ["توقيع المحاسب", "Accountant’s signature"],
          ["توقيع المدير", "Manager’s signature"],
        ].map(([ar, en]) => (
          <div key={en}>
            <span lang="ar">{ar}</span>
            <b>{en}</b>
            <i />
          </div>
        ))}
      </div>

      <footer className="rv-foot">
        {details.footer.map((item, index) => (
          <span key={item}>{index > 0 ? <em aria-hidden="true">·</em> : null}{item}</span>
        ))}
      </footer>
    </article>
  );
}
