import type { ReactNode } from "react";
import { Link } from "wouter";
import { MessageCircle, Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className={`brand-lockup ${compact ? "brand-compact" : ""}`} aria-label="أثر — الرئيسية">
      <span className="brand-stack">
        <span className="brand-word">أثر</span>
        {!compact && <span className="brand-tagline">نلتقي لنرتقي ونترك أثراً</span>}
      </span>
    </Link>
  );
}

function Header() {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="site-header">
      <div className="header-inner">
        <BrandMark />
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <Link href="/">الرئيسية</Link>
          <a href="/#years">السنوات الدراسية</a>
          <a href="/#favorites">المفضلة</a>
          <Link href="/about">عن أستاذ إسلام</Link>
        </nav>
        <div className="header-actions">
          <button className="icon-button theme-toggle" type="button" onClick={toggleTheme} aria-label={theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"}>
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell">
      <Header />
      <main className="page-main">{children}</main>
      <footer className="site-footer">
        <div className="footer-inner">
          <BrandMark compact />
          <span className="footer-motto">نلتقي لنرتقي ونترك أثراً</span>
          <span className="footer-credit">made by MR Eslam Ashraf</span>
        </div>
      </footer>
      <a className="whatsapp-float" href="https://wa.me/201275430422" target="_blank" rel="noreferrer" aria-label="تواصل معنا عبر واتساب">
        <MessageCircle size={21} />
        <span>اقتراح أو استفسار</span>
      </a>
    </div>
  );
}
