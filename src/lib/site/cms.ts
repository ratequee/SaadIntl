import { cacheLife, cacheTag } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { mapProject, type Project as SystemProject } from "@/lib/projects";
import { bodyBlocks, mapBlogPost, mapSiteDocument } from "@/lib/website";
import { seedStore } from "@/lib/site/data/seed";
import { documentAttachments, featuredImageUrlFrom, normalizeGalleryImages } from "@/lib/site/utils";
import type {
  Article,
  Category,
  ContactMessage,
  DocumentItem,
  Project,
  ProjectStatus,
  SiteSettings,
  Testimonial,
} from "@/lib/site/types";

/*
 * Content of the public website.
 *
 * Projects, articles and documents are managed in the private system:
 *   - Projects module  -> `projects` collection (published ones are shown on the website)
 *   - Website module   -> `blogPosts` (articles) and `siteDocuments` (documents)
 * Reads are cached under the "website" tag, which the system refreshes on every save.
 * While a collection has nothing published (or Firebase is not configured yet),
 * the built-in sample content from `data/seed.ts` is shown instead.
 *
 * Company settings and testimonials come from `data/seed.ts`.
 */

const SITE_TAG = "website";
const COMPANY_AUTHOR = { en: "SAAD International", ar: "سعد الدولية" };

// ------------------------------------------------------------------ helpers

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** System body text (paragraphs, "## " headings, "> " quotes) -> safe HTML for the article page. */
function bodyHtml(body: string) {
  return bodyBlocks(body)
    .map((block) =>
      block.kind === "h2"
        ? `<h2>${escapeHtml(block.text)}</h2>`
        : block.kind === "quote"
          ? `<blockquote><p>${escapeHtml(block.text)}</p></blockquote>`
          : `<p>${escapeHtml(block.text)}</p>`,
    )
    .join("");
}

function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => `<p>${escapeHtml(chunk)}</p>`)
    .join("");
}

function categoryId(type: Category["type"], slug: string) {
  return seedStore.categories.find((item) => item.type === type && item.slug === slug)?.id ?? "";
}

/** Short tag from a stored file name, so image URLs change (and caches refresh) when a photo is replaced. */
function fileVersion(path: unknown) {
  return typeof path === "string" ? (path.split("/").pop() ?? "").slice(0, 8) : "";
}

function dayToIso(day: string) {
  return day ? `${day}T00:00:00.000Z` : "";
}

const projectStatus: Record<SystemProject["status"], ProjectStatus> = {
  planning: "planning",
  active: "in_progress",
  onhold: "in_progress",
  completed: "completed",
};

const kindServices: Record<SystemProject["kind"], { en: string; ar: string }> = {
  architecture: { en: "Architectural design", ar: "التصميم المعماري" },
  fitout: { en: "Fit-out", ar: "التجهيز" },
  interior: { en: "Interior design", ar: "التصميم الداخلي" },
  construction: { en: "Construction", ar: "الإنشاءات" },
};

// ------------------------------------------------------------------ stored content (cached)

async function storedProjects(): Promise<Project[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  if (!isAdminConfigured()) return [];
  try {
    const snap = await adminDb().collection("projects").where("published", "==", true).get();
    return snap.docs.flatMap((doc) => {
      const data = doc.data();
      const project = mapProject(doc.id, data);
      if (!project || !project.hasCover || !project.slug) return [];
      const base = `/api/site-files/project/${project.id}`;
      const name = { en: project.nameEn, ar: project.nameAr || project.nameEn };
      const images = [
        { url: `${base}?v=${fileVersion(data.coverPath)}`, isFeatured: true },
        ...project.gallery.flatMap((has, i) =>
          has ? [{ url: `${base}?photo=${i + 1}&v=${fileVersion(data[`photo${i + 1}Path`])}`, isFeatured: false }] : [],
        ),
      ].map((image, index) => ({
        id: `${project.id}-${index}`,
        projectId: project.id,
        url: image.url,
        caption: { en: "", ar: "" },
        alt: name,
        isFeatured: image.isFeatured,
        displayOrder: index + 1,
      }));
      const summary = { en: project.summaryEn, ar: project.summaryAr || project.summaryEn };
      const updated = typeof data.updatedAt?.toDate === "function" ? data.updatedAt.toDate().toISOString() : dayToIso(project.startOn);
      const created = typeof data.createdAt?.toDate === "function" ? data.createdAt.toDate().toISOString() : updated;
      const item: Project = {
        id: project.id,
        slug: project.slug,
        title: name,
        excerpt: summary,
        description: { en: paragraphs(summary.en), ar: paragraphs(summary.ar) },
        categoryId: categoryId("project", project.siteCategory),
        location: { en: project.locationEn, ar: project.locationAr || project.locationEn },
        // Client details and budget stay private
        client: "",
        status: projectStatus[project.status],
        startDate: project.startOn || null,
        completionDate: project.endOn || null,
        contractValue: "",
        services: [kindServices[project.kind].en],
        featuredImageUrl: images[0].url,
        progress: null,
        isPublished: true,
        isFeatured: project.featured,
        displayOrder: 0,
        seoTitle: name,
        seoDescription: summary,
        createdAt: created,
        updatedAt: updated,
        publishedAt: updated,
        images,
      };
      return [item];
    });
  } catch (error) {
    console.error("website projects unavailable", error);
    return [];
  }
}

async function storedArticles(): Promise<Article[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  if (!isAdminConfigured()) return [];
  try {
    const snap = await adminDb().collection("blogPosts").where("status", "==", "published").get();
    return snap.docs.flatMap((doc) => {
      const post = mapBlogPost(doc.id, doc.data());
      if (!post || !post.hasCover || !post.publishedOn) return [];
      const cover = `/api/site-files/cover/${post.id}?v=${fileVersion(doc.data().coverPath)}`;
      const title = { en: post.titleEn, ar: post.titleAr || post.titleEn };
      const excerpt = { en: post.excerptEn, ar: post.excerptAr || post.excerptEn };
      const published = dayToIso(post.publishedOn);
      const item: Article = {
        id: post.id,
        slug: post.slug,
        title,
        excerpt,
        content: { en: bodyHtml(post.bodyEn), ar: bodyHtml(post.bodyAr || post.bodyEn) },
        categoryId: categoryId("article", post.category),
        featuredImageUrl: cover,
        images: [
          {
            url: cover,
            caption: { en: "", ar: "" },
            alt: { en: post.coverAltEn || post.titleEn, ar: post.coverAltAr || post.titleAr || post.titleEn },
            isFeatured: true,
            displayOrder: 1,
          },
        ],
        author: COMPANY_AUTHOR,
        readingTimeMinutes: post.readMinutes,
        isPublished: true,
        publishedAt: published,
        seoTitle: title,
        seoDescription: excerpt,
        createdAt: published,
        updatedAt: published,
      };
      return [item];
    });
  } catch (error) {
    console.error("website articles unavailable", error);
    return [];
  }
}

async function storedDocuments(): Promise<DocumentItem[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  if (!isAdminConfigured()) return [];
  try {
    const snap = await adminDb().collection("siteDocuments").where("status", "==", "published").get();
    return snap.docs
      .flatMap((doc) => {
        const data = doc.data();
        const item = mapSiteDocument(doc.id, data);
        if (!item || !item.hasFile) return [];
        const created = typeof data.createdAt?.toDate === "function" ? data.createdAt.toDate().toISOString() : "";
        const updated = typeof data.updatedAt?.toDate === "function" ? data.updatedAt.toDate().toISOString() : created;
        const file = {
          url: `/api/site-files/document/${item.id}`,
          fileName: `${item.fileName || "document"}.pdf`,
          fileType: "application/pdf",
          fileSize: item.size,
        };
        const document: DocumentItem = {
          id: item.id,
          slug: item.id,
          title: { en: item.titleEn, ar: item.titleAr || item.titleEn },
          description: { en: item.descEn, ar: item.descAr || item.descEn },
          categoryId: categoryId("document", item.category),
          fileUrl: file.url,
          fileName: file.fileName,
          fileType: file.fileType,
          fileSize: file.fileSize,
          thumbnailUrl: "",
          files: [file],
          hasExpiry: false,
          expiresAt: null,
          isPublished: true,
          displayOrder: item.order,
          createdAt: created,
          updatedAt: updated,
          publishedAt: updated,
        };
        return [{ document, order: item.order }];
      })
      .sort((a, b) => a.order - b.order)
      .map(({ document }) => document);
  } catch (error) {
    console.error("website documents unavailable", error);
    return [];
  }
}

// ------------------------------------------------------------------ normalisation (same as before)

function withProjectFeatured(project: Project): Project {
  return { ...project, featuredImageUrl: featuredImageUrlFrom(project.images, project.featuredImageUrl) };
}

function withArticleImages(article: Article): Article {
  const images = normalizeGalleryImages(article.images, article.featuredImageUrl);
  return { ...article, images, featuredImageUrl: featuredImageUrlFrom(images, article.featuredImageUrl) };
}

function normalizeDocument(doc: DocumentItem): DocumentItem {
  const files = documentAttachments(doc);
  const first = files[0];
  return {
    ...doc,
    files,
    fileUrl: first?.url || doc.fileUrl || "",
    fileName: first?.fileName || doc.fileName || "",
    fileType: first?.fileType || doc.fileType || "",
    fileSize: first?.fileSize ?? doc.fileSize ?? 0,
  };
}

async function allProjects() {
  const stored = await storedProjects();
  const source = stored.length > 0 ? stored : seedStore.projects.filter((item) => item.isPublished);
  // Sample projects were all featured; real ones follow the "featured" tick, or all of them if none is ticked
  const anyFeatured = source.some((item) => item.isFeatured);
  return source.map((item) => withProjectFeatured(anyFeatured ? item : { ...item, isFeatured: true }));
}

async function allArticles() {
  const stored = await storedArticles();
  return (stored.length > 0 ? stored : seedStore.articles.filter((item) => item.isPublished)).map(withArticleImages);
}

async function allDocuments() {
  const stored = await storedDocuments();
  return (stored.length > 0 ? stored : seedStore.documents.filter((item) => item.isPublished)).map(normalizeDocument);
}

function searchableText(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

function categoryName(id: string, locale?: string) {
  const category = seedStore.categories.find((entry) => entry.id === id);
  if (!category) return "";
  return locale === "ar" ? category.name.ar : locale === "en" ? category.name.en : `${category.name.en} ${category.name.ar}`;
}

function localizedFields(locale: string | undefined, ...values: { en: string; ar: string }[]) {
  return values.flatMap((value) => (locale === "ar" ? [value.ar] : locale === "en" ? [value.en] : [value.en, value.ar]));
}

function byCategory<T extends { categoryId: string }>(items: T[], type: Category["type"], slug?: string) {
  if (!slug || slug === "all") return items;
  const id = categoryId(type, slug);
  return id ? items.filter((item) => item.categoryId === id) : items;
}

const newestFirst = <T extends { createdAt: string }>(items: T[]) =>
  [...items].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

// ------------------------------------------------------------------ public API (used by the website pages)

export async function getSettings(): Promise<SiteSettings> {
  return seedStore.settings;
}

export async function getCategories(type?: Category["type"]) {
  return type ? seedStore.categories.filter((item) => item.type === type) : seedStore.categories;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  return seedStore.testimonials.filter((item) => item.isPublished).sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function getProjects(options?: {
  includeDrafts?: boolean;
  featured?: boolean;
  category?: string;
  status?: string;
  query?: string;
  locale?: string;
}) {
  let projects = byCategory(await allProjects(), "project", options?.category);
  if (options?.featured) projects = projects.filter((item) => item.isFeatured);
  if (options?.status && options.status !== "all") projects = projects.filter((item) => item.status === options.status);
  const query = options?.query?.trim().toLowerCase();
  if (query) {
    projects = projects.filter((item) =>
      searchableText(
        [
          ...localizedFields(options?.locale, item.title, item.location, item.excerpt, item.description),
          categoryName(item.categoryId, options?.locale),
        ].join(" "),
      ).includes(query),
    );
  }
  return newestFirst(projects);
}

export async function getProjectBySlug(slug: string) {
  return (await allProjects()).find((item) => item.slug === slug) || null;
}

export async function getArticles(options?: { includeDrafts?: boolean; category?: string; query?: string; locale?: string }) {
  let articles = byCategory(await allArticles(), "article", options?.category);
  const query = options?.query?.trim().toLowerCase();
  if (query) {
    articles = articles.filter((item) =>
      searchableText(
        [
          ...localizedFields(options?.locale, item.title, item.excerpt, item.content, item.author),
          categoryName(item.categoryId, options?.locale),
        ].join(" "),
      ).includes(query),
    );
  }
  return newestFirst(articles);
}

export async function getArticleBySlug(slug: string) {
  return (await allArticles()).find((item) => item.slug === slug) || null;
}

export async function getRelatedArticles(article: Article, limit = 3) {
  const articles = await getArticles();
  return articles
    .filter((item) => item.id !== article.id && item.categoryId === article.categoryId)
    .concat(articles.filter((item) => item.id !== article.id))
    .filter((item, index, list) => list.findIndex((entry) => entry.id === item.id) === index)
    .slice(0, limit);
}

export async function getDocuments(options?: { includeDrafts?: boolean; category?: string; query?: string; locale?: string }) {
  let documents = byCategory(await allDocuments(), "document", options?.category);
  const query = options?.query?.trim().toLowerCase();
  if (query) {
    documents = documents.filter((item) =>
      searchableText(
        [
          ...localizedFields(options?.locale, item.title, item.description),
          categoryName(item.categoryId, options?.locale),
          ...item.files.map((file) => file.fileName),
        ].join(" "),
      ).includes(query),
    );
  }
  return documents;
}

export async function getDocumentBySlug(slug: string) {
  return (await allDocuments()).find((item) => item.slug === slug) || null;
}

/**
 * Saves a contact-form enquiry to the `consultations` collection (server only).
 * Returns false when Firebase is not configured.
 */
export async function addContactMessage(input: Omit<ContactMessage, "id" | "createdAt">) {
  if (!isAdminConfigured()) return false;
  await adminDb().collection("consultations").add({
    name: input.name,
    email: input.email,
    phone: input.phone,
    subject: input.subject,
    message: input.message,
    locale: input.locale === "ar" ? "ar" : "en",
    source: "contact",
    status: "new",
    createdAt: FieldValue.serverTimestamp(),
  });
  return true;
}
