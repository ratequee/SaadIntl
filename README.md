# SAAD International Projects

Bilingual (English / Arabic) public website and private company system for
SAAD International Projects W.L.L. — project management, construction and interior design in Qatar.

## What is in this app

| Area | URL | Code |
| --- | --- | --- |
| Public website | `/en`, `/en/about`, `/en/projects`, `/en/articles`, `/en/documents`, `/en/contact` (and `/ar/...`) | `src/app/(site)`, `src/components/site`, `src/lib/site`, `src/styles/site.css`, text in `messages/*.json` under `site` |
| Private system (dashboard) | `/en/admin` → overview, offers, projects, reports, accounting, HR, payroll, documents, website, users, settings | `src/app/(system)/[locale]/admin`, `src/components`, `src/server`, `src/lib`, `src/styles/system.css` |
| Client receipt links | `/en/receipt/<token>` | `src/app/(system)/[locale]/receipt` |

`/admin` (the old CMS address) opens the system. Signed-out visitors are sent to `/en/admin/sign-in`.

## Stack

- Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4
- English LTR / Arabic RTL via `next-intl`
- Firebase: Authentication, Firestore and Storage (rules in `firestore.rules` and `storage.rules`)
- Claude API for the report assistant and weekly summaries (optional)

## Website content

The public pages read their content from the system:

- **Projects** — a project in the *Projects* module with "Show this project on the website" ticked, a summary and a cover photo.
  Its website category (Villas / Commercial / Interiors) and "Feature on the home page" are set in the same form.
- **Articles** and **documents** — the *Website* module (articles = posts, documents = public PDFs).

Until something is published, the website shows the built-in content in `src/lib/site/data/seed.ts`
(company details, testimonials, sample projects, articles and documents). Company details and testimonials
always come from that file.

Contact-form enquiries are saved to the `consultations` collection and emailed to `CONTACT_TO_EMAIL`.

## Quick start

```bash
npm install
cp env.example .env.local   # fill in the Firebase values
npm run admin:create         # creates the first Super Admin from FIREBASE_BOOTSTRAP_*
npm run dev
```

Deploy the Firestore and Storage rules once per Firebase project:

```bash
npx firebase-tools deploy --only firestore:rules,storage --project <firebase-project-id>
```

## Environment

See `env.example` for every variable and where to find it.

## Company details on documents

Quotations, contracts and receipt vouchers print the company details saved in
**Settings > Company details** (Super Admin only; stored in `settings/company`). Until they are
saved, the name, phone, email and website shown on the public site are used; set the commercial
registration number, address, office and authorized signatory there before issuing documents.

## Design

Both the website and the system use the SAAD palette:

- Gold `#C8A36A`
- Ink `#12171C` / `#151B21`
- Cream `#F1E6D3`
- Slate `#56626E`
- Espresso `#1B1509`

Fonts: Plus Jakarta Sans (Latin) and IBM Plex Sans Arabic.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run admin:create
```
