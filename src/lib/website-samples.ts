import type { BlogCategory, SiteDocCategory } from "@/lib/website";
import { seedStore } from "@/lib/site/data/seed";

/*
 * Sample website content (from the website's built-in content in lib/site/data/seed.ts).
 * The public pages show these until the first real article / document is published
 * from the system's Website module; the Website module lists them as "Sample".
 */

function categorySlug(id: string) {
  return seedStore.categories.find((item) => item.id === id)?.slug ?? "";
}

export type SamplePost = {
  slug: string;
  titleEn: string;
  titleAr: string;
  category: BlogCategory;
  publishedOn: string;
  image: string;
};

export const samplePosts: SamplePost[] = seedStore.articles
  .filter((item) => item.isPublished)
  .map((item) => ({
    slug: item.slug,
    titleEn: item.title.en,
    titleAr: item.title.ar,
    category: categorySlug(item.categoryId) as BlogCategory,
    publishedOn: (item.publishedAt ?? item.createdAt).slice(0, 10),
    image: item.featuredImageUrl,
  }));

export type SampleDocument = {
  titleEn: string;
  titleAr: string;
  category: SiteDocCategory;
};

export const sampleDocuments: SampleDocument[] = seedStore.documents
  .filter((item) => item.isPublished)
  .map((item) => ({
    titleEn: item.title.en,
    titleAr: item.title.ar,
    category: categorySlug(item.categoryId) as SiteDocCategory,
  }));
