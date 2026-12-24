import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertCircle, ArrowLeft, ArrowUpLeft, BookOpen, ChevronLeft, Clipboard, ExternalLink, Search, Share2, Sparkles, Star, X } from "lucide-react";
import { toast } from "sonner";
import FavoriteButton from "@/components/FavoriteButton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { ACADEMIC_YEARS, getTermInfo, makeTermFavoriteId, parseTermFavoriteId } from "@/lib/academic";
import { normalizeArabic } from "@/lib/arabic";
import type { Subject, Summary } from "@/lib/catalog";

export async function shareSummary(summary: Summary) {
  try {
    if (navigator.share) {
      await navigator.share({ title: summary.title, text: `تلخيص ${summary.title} على منصة أثر`, url: summary.drive_url });
      return;
    }
    await navigator.clipboard.writeText(summary.drive_url);
    toast.success("تم نسخ رابط التلخيص");
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return;
    try {
      await navigator.clipboard.writeText(summary.drive_url);
      toast.success("تم نسخ رابط التلخيص");
    } catch {
      toast.error("تعذر مشاركة الرابط. جرّب نسخه يدويًا.");
    }
  }
}

export async function copySummary(summary: Summary) {
  try {
    await navigator.clipboard.writeText(summary.drive_url);
    toast.success("نسخنا الرابط — صار جاهزًا للمشاركة");
  } catch {
    toast.error("تعذر نسخ الرابط من هذا المتصفح");
  }
}

export function SummaryCard({ summary, subject, isNew = false, compact = false }: { summary: Summary; subject?: Subject; isNew?: boolean; compact?: boolean }) {
  return (
    <article className={`summary-card ${compact ? "summary-card-compact" : ""}`}>
      <div className="summary-card-main">
        <div className="summary-card-icon"><BookOpen size={19} /></div>
        <div className="summary-card-copy">
          {(subject || summary.category) && <span className="summary-subject">{subject?.name}{summary.category && <b className="category-chip">{summary.category}</b>}</span>}
          <a className="summary-title" href={summary.drive_url} target="_blank" rel="noreferrer">{summary.title}<ExternalLink size={14} /></a>
          {summary.english_title && <span className="summary-en" dir="ltr">{summary.english_title}</span>}
        </div>
        {isNew && <span className="new-badge">جديد</span>}
        <div className="summary-actions">
          <FavoriteButton kind="summary" id={summary.id} label={`موضوع ${summary.title}`} />
          <button type="button" onClick={() => void copySummary(summary)} aria-label="نسخ رابط التلخيص"><Clipboard size={16} /></button>
          <button type="button" onClick={() => void shareSummary(summary)} aria-label="مشاركة التلخيص"><Share2 size={16} /></button>
        </div>
      </div>
    </article>
  );
}

function YearCard({ year, subjects, summaries }: { year: (typeof ACADEMIC_YEARS)[number]; subjects: Subject[]; summaries: Summary[] }) {
  const yearSubjects = subjects.filter((subject) => subject.academic_year === year.number);
  const subjectIds = new Set(yearSubjects.map((subject) => subject.id));
  const summaryCount = summaries.filter((summary) => subjectIds.has(summary.subject_id)).length;
  return (
    <Link href={`/years/${year.number}`} className="year-card">
      <span className="year-card-index">{String(year.number).padStart(2, "0")}</span>
      <span className="year-card-copy"><strong>{year.label}</strong><small>{year.terms.length} فصول دراسية</small></span>
      <span className="year-card-count">{yearSubjects.length} مادة <i /> {summaryCount} موضوع</span>
      <span className="subject-arrow"><ArrowUpLeft size={18} /></span>
    </Link>
  );
}

function FavoriteLink({ href, eyebrow, title, meta }: { href: string; eyebrow: string; title: string; meta: string }) {
  return (
    <Link className="favorite-link" href={href}>
      <span className="favorite-link-star"><Star size={16} fill="currentColor" /></span>
      <span className="favorite-link-copy"><small>{eyebrow}</small><strong>{title}</strong><em>{meta}</em></span>
      <ArrowUpLeft size={17} />
    </Link>
  );
}

export default function Home() {
  const { subjects, summaries, favorites, isFavorite, loading, loadError, refresh } = useWorkspace();
  const [search, setSearch] = useState("");
  const normalizedSearch = normalizeArabic(search);
  const matched = useMemo(() => {
    if (!normalizedSearch) return [];
    return summaries.filter((item) => {
      const subjectName = subjects.find((subject) => subject.id === item.subject_id)?.name ?? "";
      const haystack = normalizeArabic([item.title, item.english_title, item.category, subjectName, ...item.keywords].join(" "));
      return normalizedSearch.split(" ").every((word) => haystack.includes(word));
    });
  }, [normalizedSearch, summaries, subjects]);
  const recent = useMemo(() => [...summaries].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)).slice(0, 4), [summaries]);
  const newestIds = new Set(recent.map((item) => item.id));
  const favoriteSubjects = subjects.filter((subject) => isFavorite("subject", subject.id));
  const favoriteSummaries = summaries.filter((summary) => isFavorite("summary", summary.id));
  const favoriteTerms = favorites.filter((item) => item.kind === "term").flatMap((item) => {
    const parsed = parseTermFavoriteId(item.id);
    const term = parsed && getTermInfo(parsed.year, parsed.term);
    return parsed && term ? [{ ...parsed, term }] : [];
  });

  return (
    <div className="home-page">
      <section className="catalog-intro">
        <span className="section-kicker"><span className="intro-kicker-dot" /> مكتبة أثر الدراسية</span>
        <h1>اختَر سنتك الدراسية وابدأ التصفّح</h1>
        <p>المحتوى مرتب حسب السنة والفصل، والتلخيص يفتح مباشرة على Google Drive.</p>
      </section>

      <section className="search-section" aria-label="البحث عن تلخيص">
        <div className="section-kicker search-kicker">ابحث باسم الموضوع أو المصطلح الإنجليزي</div>
        <label className="search-box">
          <Search size={21} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="اكتب اسم الموضوع... مثال: ضغط الدم أو Hypertension" aria-label="ابحث باسم الموضوع" />
          {search && <button type="button" className="clear-search" onClick={() => setSearch("")} aria-label="مسح البحث"><X size={18} /></button>}
          <span className="search-shortcut">بحث</span>
        </label>
        {normalizedSearch && (
          <div className="search-results">
            <div className="search-results-head"><span>نتائج البحث</span><span>{matched.length} نتيجة</span></div>
            {matched.length ? matched.map((summary) => <SummaryCard key={summary.id} summary={summary} subject={subjects.find((subject) => subject.id === summary.subject_id)} isNew={newestIds.has(summary.id)} compact />) : (
              <div className="empty-search"><Search size={21} /><span>{loading ? "بنحمّل التلخيصات..." : loadError ? "تعذر تحميل النتائج. راجع التنبيه وحاول مرة أخرى." : "ما لقيناش موضوع بالاسم ده. جرّب كلمة تانية أو اختَر السنة الدراسية."}</span></div>
            )}
          </div>
        )}
        <p className="search-hint"><Sparkles size={14} /> البحث يفهم الكتابة العربية والمصطلحات الإنجليزية والأسماء البديلة</p>
      </section>

      {loadError && <div className="home-data-error" role="alert"><AlertCircle size={18} /><span>{loadError}</span><button type="button" onClick={() => void refresh()}>إعادة المحاولة</button></div>}

      {!normalizedSearch && <>
        <section id="favorites" className="favorites-section">
          <div className="section-heading"><div><span className="section-kicker">وصول سريع من جهازك</span><h2><Star size={21} fill="currentColor" /> مفضلّاتك</h2></div><span className="section-count">{favorites.length} عناصر <span className="count-dot" /></span></div>
          {favorites.length > 0 ? <>
            {favoriteTerms.length > 0 && <div className="favorite-links-grid">{favoriteTerms.map(({ year, term }) => {
            const academicYear = ACADEMIC_YEARS.find((item) => item.number === year)!;
            return <FavoriteLink key={`${year}:${term.key}`} href={`/years/${year}/${term.key}`} eyebrow={academicYear.label} title={term.label} meta="فصل دراسي" />;
            })}</div>}
            {favoriteSubjects.length > 0 && <div className="favorite-links-grid">{favoriteSubjects.map((subject) => {
            const year = ACADEMIC_YEARS.find((item) => item.number === subject.academic_year);
            const term = getTermInfo(subject.academic_year, subject.term);
            return <FavoriteLink key={subject.id} href={`/subjects/${subject.id}`} eyebrow={`${year?.label ?? ""} · ${term?.label ?? ""}`} title={subject.name} meta="مادة دراسية" />;
            })}</div>}
            {favoriteSummaries.length > 0 && <div className="recent-list">{favoriteSummaries.map((summary) => <SummaryCard key={summary.id} summary={summary} subject={subjects.find((subject) => subject.id === summary.subject_id)} isNew={newestIds.has(summary.id)} compact />)}</div>}
          </> : <div className="favorites-empty"><Star size={18} /><span>لسه ما حفظتش حاجة. اضغط نجمة الفصل أو المادة أو الموضوع عشان تلاقيه هنا بسرعة.</span></div>}
        </section>

        <section id="years" className="years-section">
          <div className="section-heading">
            <div><span className="section-kicker">محتوى منظّم حسب دراستك</span><h2>السنوات الدراسية</h2></div>
            <span className="section-count">٤ سنوات <span className="count-dot" /></span>
          </div>
          <div className="year-grid">{ACADEMIC_YEARS.map((year) => <YearCard key={year.number} year={year} subjects={subjects} summaries={summaries} />)}</div>
        </section>

        <section className="recent-section">
          <div className="section-heading">
            <div><span className="section-kicker">أضيفت مؤخرًا</span><h2>آخر ما أُضيف <span className="heading-star">✳</span></h2></div>
            {recent.length > 0 && <span className="recent-live"><span /> يتجدّد باستمرار</span>}
          </div>
          {recent.length ? <div className="recent-list">{recent.map((item) => <SummaryCard key={item.id} summary={item} subject={subjects.find((subject) => subject.id === item.subject_id)} isNew={newestIds.has(item.id)} />)}</div> : loadError ? null : (
            <div className="recent-empty"><div className="empty-icon"><BookOpen size={23} /></div><div><strong>قريبًا، أول تلخيص هيكون هنا</strong><p>أول ما يتم نشر أول موضوع، هتلاقيه في القسم ده مباشرة.</p></div></div>
          )}
        </section>
      </>}

      <section className="browse-strip">
        <div className="browse-decoration">✳</div>
        <div><span>جاهز تكمّل؟</span><strong>ابدأ بالسنة، وبعدها اختَر الفصل والمادة.</strong></div>
        <button type="button" onClick={() => document.getElementById("years")?.scrollIntoView({ behavior: "smooth" })} className="browse-button">السنوات الدراسية <ChevronLeft size={18} /></button>
      </section>
      <div className="home-bottom-spacer" />
    </div>
  );
}
