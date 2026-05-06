import { getCloudflareContext } from "@opennextjs/cloudflare";
import { inArray, eq } from "drizzle-orm";
import Link from "next/link";
import { createDb } from "@/db";
import { siteSettings, categories, pages } from "@/db/schema";
import LayoutZone from "@/components/frontend/LayoutZone";
import SiteNav from "@/components/frontend/SiteNav";

export const dynamic = "force-dynamic";

async function getSiteData() {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);
    const [settings, cats, footerPages] = await Promise.all([
      db
        .select()
        .from(siteSettings)
        .where(
          inArray(siteSettings.key, [
            "site_name",
            "site_description",
            "site_logo",
            "site_favicon",
          ])
        ),
      db
        .select({ id: categories.id, name: categories.name, slug: categories.slug })
        .from(categories)
        .orderBy(categories.sortOrder),
      db
        .select({ id: pages.id, title: pages.title, slug: pages.slug, sortOrder: pages.sortOrder })
        .from(pages)
        .where(eq(pages.isPublished, true))
        .orderBy(pages.sortOrder),
    ]);
    const settingsMap: Record<string, string> = {};
    for (const s of settings) settingsMap[s.key] = s.value;
    return { settings: settingsMap, categories: cats, footerPages };
  } catch {
    return { settings: {}, categories: [], footerPages: [] };
  }
}

export default async function FrontendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings, categories: cats, footerPages } = await getSiteData();
  const siteName = settings.site_name ?? "OneStation";

  return (
    <div
      className="frontend-theme"
      style={{
        backgroundColor: "var(--frontend-page-bg)",
        minHeight: "100vh",
        color: "var(--frontend-text-primary)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Slot: head zone (ads/announcements) */}
      <LayoutZone zoneKey="head" className="w-full" />

      <SiteNav siteName={siteName} siteLogo={settings.site_logo} categories={cats} />

      <main style={{ flex: 1 }} className="w-full">{children}</main>

      {/* Footer */}
      <footer style={{ marginTop: "auto", borderTop: "1px solid var(--frontend-divider)" }}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-semibold text-sm tracking-tight shrink-0"
            style={{ color: "var(--frontend-text-muted)" }}
          >
            {siteName}
          </Link>
          {footerPages.length > 0 && (
            <nav className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1">
              {footerPages.map((p) => (
                <Link
                  key={p.id}
                  href={`/pages/${p.slug}`}
                  className="text-sm transition-opacity hover:opacity-70"
                  style={{ color: "var(--frontend-text-muted)" }}
                >
                  {p.title}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </footer>
    </div>
  );
}
