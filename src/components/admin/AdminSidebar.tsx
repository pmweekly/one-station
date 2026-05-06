"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Gamepad2,
  Tag,
  Package,
  FileText,
  Layers,
  Settings,
  MessageSquare,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  BookOpen,
} from "lucide-react";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/games", label: "Games", icon: Gamepad2 },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/collections", label: "Collections", icon: Package },
  { href: "/admin/articles", label: "Articles", icon: FileText },
  { href: "/admin/pages", label: "Static Pages", icon: BookOpen },
  { href: "/admin/comments", label: "Comments", icon: MessageSquare },
  { href: "/admin/feedback", label: "Feedback", icon: AlertTriangle },
  { href: "/admin/layout", label: "Layout Builder", icon: Layers },
  { href: "/admin/settings", label: "Site Settings", icon: Settings },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-black/10 bg-white flex flex-col min-h-screen">
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b border-black/10">
        <Link href="/admin" className="font-semibold text-sm tracking-tight flex items-center gap-2">
          <Gamepad2 size={18} strokeWidth={1.5} />
          OneStation
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon: Icon, exact }) => {
          const isActive = exact
            ? pathname === href
            : pathname.startsWith(href) && pathname !== "/admin";

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? "bg-black text-white"
                  : "text-black/60 hover:bg-black/5 hover:text-black"
              }`}
            >
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-black/10">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-xs text-black/40 hover:text-black transition-colors"
        >
          <ExternalLink size={12} />
          View site
        </a>
      </div>
    </aside>
  );
}
