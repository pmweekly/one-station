"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Menu, X, Search, Gamepad2, Sun, Moon } from "lucide-react";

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
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

  useEffect(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem("theme") : null;
    const initial = saved === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", initial);
    setTheme(initial);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    setTheme(next);
  };

  const isLight = theme === "light";

  // 两种主题均为暗黑游戏风，切换按钮统一用霓虹绿强调色
  const toggleBtnStyle = {
    color: "#00ff88",
    borderColor: "rgba(0,255,136,0.3)",
    backgroundColor: "rgba(0,255,136,0.08)",
  };

  return (
    <header
      className="sticky top-0 z-40"
      style={{
        backgroundColor: "var(--frontend-nav-bg)",
        borderBottom: "1px solid var(--frontend-nav-border)",
      }}
    >
      <div className="max-w-full mx-auto px-4 h-16 flex items-center">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-extrabold text-2xl tracking-tighter shrink-0"
          style={{ color: "#00ff88", textShadow: "0 0 16px rgba(0,255,136,0.6)" }}
        >
          {siteLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={siteLogo} alt={siteName} className="h-10 w-auto object-contain" />
          ) : (
            <Gamepad2 size={30} strokeWidth={2} />
          )}
          <span className="hidden sm:inline">{siteName}</span>
        </Link>

        {/* Center: category links */}
        {categories.length > 0 && (
          <nav className="hidden md:flex items-center justify-center flex-1 gap-1">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/${cat.slug}`}
                className="px-3 py-1 rounded-md font-bold whitespace-nowrap transition-colors"
                style={{
                  fontSize: "1.1rem",
                  letterSpacing: "0.01em",
                  color: "var(--frontend-text-primary)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--frontend-accent-strong)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--frontend-text-primary)";
                }}
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        )}
        {categories.length === 0 && <div className="flex-1" />}

        {/* Desktop right: search + theme toggle */}
        <div className="hidden md:flex items-center gap-2 shrink-0">

          <form onSubmit={handleSearchSubmit} className="flex">
            <input
              type="search"
              name="q"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search games..."
              className="w-44 px-3 py-1.5 rounded-l-xl text-sm"
              style={{
                backgroundColor: "var(--frontend-nav-search-bg)",
                color: "var(--frontend-nav-search-text)",
                border: "1.5px solid var(--frontend-nav-search-border)",
                borderRight: "0",
                outline: "none",
                transition: "border-color 0.15s",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#00ff88"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--frontend-nav-search-border)"; }}
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-r-xl flex items-center justify-center transition-colors cursor-pointer"
              style={{
                backgroundColor: "var(--frontend-nav-search-bg)",
                border: "1.5px solid var(--frontend-nav-search-border)",
                borderLeft: "0",
              }}
              aria-label="Search"
              onMouseEnter={(e) => { e.currentTarget.querySelector("svg")?.setAttribute("color", "#00ff88"); }}
              onMouseLeave={(e) => { e.currentTarget.querySelector("svg")?.setAttribute("color", "var(--frontend-nav-search-text)"); }}
            >
              <Search size={16} style={{ color: "var(--frontend-nav-search-text)", transition: "color 0.15s" }} />
            </button>
          </form>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center p-2 rounded-full border transition-colors"
            style={toggleBtnStyle}
            aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}
            title={isLight ? "Dark" : "Light"}
          >
            {isLight ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>

        {/* Mobile: hamburger */}
        <button
          className="md:hidden p-1.5 rounded-full hover:bg-white/10"
          style={{ color: "#00ff88" }}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          className="md:hidden px-4 py-3 flex flex-col gap-1"
          style={{
            backgroundColor: "var(--frontend-nav-bg)",
            borderTop: `1px solid var(--frontend-nav-border)`,
          }}
        >
          {/* Mobile search */}
          <form onSubmit={handleSearchSubmit} className="flex mb-2">
            <input
              type="search"
              name="q"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search games..."
              className="flex-1 px-3 py-2 rounded-l-xl text-sm"
              style={{
                backgroundColor: "var(--frontend-nav-search-bg)",
                color: "var(--frontend-nav-search-text)",
                border: "1.5px solid var(--frontend-nav-search-border)",
                borderRight: "0",
                outline: "none",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#00ff88"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--frontend-nav-search-border)"; }}
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-r-xl flex items-center justify-center cursor-pointer"
              style={{
                backgroundColor: "var(--frontend-nav-search-bg)",
                border: "1.5px solid var(--frontend-nav-search-border)",
                borderLeft: "0",
              }}
            >
              <Search size={16} style={{ color: "var(--frontend-nav-search-text)" }} />
            </button>
          </form>

          <button
            type="button"
            onClick={() => { toggleTheme(); setMenuOpen(false); }}
            className="py-2 text-sm text-left font-medium"
            style={{ color: "#00ff88" }}
          >
            {isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          </button>

          <div className="border-t my-1" style={{ borderColor: "var(--frontend-nav-border)" }} />
          <p className="text-xs font-semibold mb-1" style={{ color: isLight ? "#666666" : "#999999" }}>
            Categories
          </p>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${cat.slug}`}
              className="py-2 text-sm"
              style={{ color: "var(--frontend-text-primary)" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "#00ff88"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--frontend-text-primary)"; }}
              onClick={() => setMenuOpen(false)}
            >
              {cat.name}
            </Link>
          ))}
          <div className="border-t my-1" style={{ borderColor: "var(--frontend-nav-border)" }} />
          <Link
            href="/articles"
            className="py-2 text-sm"
            style={{ color: "var(--frontend-text-primary)" }}
            onClick={() => setMenuOpen(false)}
          >
            Articles
          </Link>
        </div>
      )}
    </header>
  );
}
