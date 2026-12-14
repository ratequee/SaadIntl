import { redirect } from "next/navigation";

/** /<locale>/admin opens the system's overview (which sends signed-out visitors to sign-in). */
export default async function AdminHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale === "ar" ? "ar" : "en"}/admin/overview`);
}
