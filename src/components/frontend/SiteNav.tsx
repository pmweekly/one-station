"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu, X, Search, Gamepad2 } from "lucide-react";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface SiteNavProps {
  siteName: string;
  siteLogo?: string;
  categories: Category[];
}

export default function SiteNav({ siteName, siteLogo, categories }: SiteNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-black/10 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-sm tracking-tight shrink-0"
        >
          {siteLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={siteLogo} alt={siteName} className="h-7 w-auto object-contain" />
          ) : (
            <Gamepad2 size={20} strokeWidth={1.5} />
          )}
          {siteName}
        </Link>

        {/* Category tabs — desktop */}
        <nav className="hidden md:flex items-center gap-1 ml-4 overflow-x-auto">
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="px-3 py-1.5 rounded-full text-sm whitespace-nowrap hover:bg-black/5 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Search — desktop */}
        <Link
          href="/search"
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-black/15 text-sm text-black/50 hover:border-black/40 transition-colors"
        >
          <Search size={14} />
          Search…
        </Link>

        {/* Articles */}
        <Link
          href="/articles"
          className="hidden md:block text-sm hover:underline underline-offset-4"
        >
          Articles
        </Link>

        {/* Mobile: search + hamburger */}
        <Link href="/search" className="md:hidden p-1.5 rounded-full hover:bg-black/5">
          <Search size={18} />
        </Link>
        <button
          className="md:hidden p-1.5 rounded-full hover:bg-black/5"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-black/10 bg-white px-4 py-3 flex flex-col gap-1">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="py-2 text-sm hover:underline underline-offset-4"
              onClick={() => setMenuOpen(false)}
            >
              {cat.name}
            </Link>
          ))}
          <Link
            href="/articles"
            className="py-2 text-sm hover:underline underline-offset-4"
            onClick={() => setMenuOpen(false)}
          >
            Articles
          </Link>
        </div>
      )}
    </header>
  );
}
