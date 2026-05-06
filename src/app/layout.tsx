import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { createDb } from "@/db";
import { siteSettings } from "@/db/schema";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  let favicon: string | undefined;
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);
    const row = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, "site_favicon"))
      .limit(1);
    favicon = row[0]?.value || undefined;
  } catch {
    // favicon is optional
  }
  return {
    title: { default: "OneStation", template: "%s | OneStation" },
    description: "Play the best online games",
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com"),
    ...(favicon ? { icons: { icon: favicon, shortcut: favicon } } : {}),
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" data-theme="dark">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

