import { getCloudflareContext } from "@opennextjs/cloudflare";
import { inArray } from "drizzle-orm";
import Link from "next/link";
import { createDb } from "@/db";
import { siteSettings, categories } from "@/db/schema";
import LayoutZone from "@/components/frontend/LayoutZone";
import SiteNav from "@/components/frontend/SiteNav";

export const dynamic = "force-dynamic";

async function getSiteData() {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);
    const [settings, cats] = await Promise.all([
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
    ]);
    const settingsMap: Record<string, string> = {};
    for (const s of settings) settingsMap[s.key] = s.value;
    return { settings: settingsMap, categories: cats };
  } catch {
    return { settings: {}, categories: [] };
  }
}

export default async function FrontendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings, categories: cats } = await getSiteData();
  const siteName = settings.site_name ?? "OneStation";

  return (
    <>
      {/* Slot: head zone (ads/announcements) */}
      <LayoutZone zoneKey="head" className="w-full" />

      <SiteNav siteName={siteName} siteLogo={settings.site_logo} categories={cats} />

      <main className="flex-1 w-full">{children}</main>

      {/* Footer */}
      <footer className="border-t border-black/10 mt-16">
        <LayoutZone zoneKey="top_content" className="max-w-6xl mx-auto px-4 py-6" />
        <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <Link href="/" className="font-semibold text-sm tracking-tight">
              {siteName}
            </Link>
            {settings.site_description && (
              <p className="mt-2 text-sm text-black/50 leading-relaxed">
                {settings.site_description}
              </p>
            )}
          </div>
          <LayoutZone zoneKey="footer2" />
          <LayoutZone zoneKey="footer3" />
        </div>
        <div className="border-t border-black/10">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between text-xs text-black/40">
            <LayoutZone zoneKey="footer_copyright" />
            <span>
              © {new Date().getFullYear()} {siteName}
            </span>
          </div>
        </div>
        <LayoutZone zoneKey="footer" className="max-w-6xl mx-auto px-4 pb-6" />
      </footer>
    </>
  );
}
