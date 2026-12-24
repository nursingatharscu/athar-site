import { Link, useRoute } from "wouter";
import { AlertCircle, ArrowUpLeft, BookOpen, ChevronLeft } from "lucide-react";
import FavoriteButton from "@/components/FavoriteButton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getAcademicYear } from "@/lib/academic";

export default function AcademicYearPage() {
  const [, params] = useRoute("/years/:year");
  const { subjects, summaries, loading, loadError, refresh } = useWorkspace();
  const year = getAcademicYear(Number(params?.year));

  if (!year) return <div className="content-state">السنة الدراسية غير متاحة. <Link href="/">ارجع للرئيسية</Link></div>;

  return (
    <div className="content-page catalog-page">
      <div className="breadcrumbs"><Link href="/">الرئيسية</Link><ChevronLeft size={14} /><Link href="/#years">السنوات الدراسية</Link><ChevronLeft size={14} /><span>{year.label}</span></div>
      <div className="page-title-block"><span className="section-kicker">الفصول الدراسية</span><h1>{year.label}</h1><p>اختَر الفصل الدراسي لمشاهدة مواده والتلخيصات المتاحة.</p></div>
      {loadError && <div className="home-data-error" role="alert"><AlertCircle size={18} /><span>{loadError}</span><button type="button" onClick={() => void refresh()}>إعادة المحاولة</button></div>}
      <div className="term-grid">
        {year.terms.map((term, index) => {
          const yearSubjects = subjects.filter((subject) => subject.academic_year === year.number && subject.term === term.key);
          const ids = new Set(yearSubjects.map((subject) => subject.id));
          const topicCount = summaries.filter((summary) => ids.has(summary.subject_id)).length;
          return (
            <article className="term-card" key={term.key}>
              <Link className="term-card-link" href={`/years/${year.number}/${term.key}`}>
                <span className="year-card-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="year-card-copy"><strong>{term.label}</strong><small>{yearSubjects.length} مواد دراسية</small></span>
                <span className="year-card-count">{topicCount} موضوع</span>
                <ArrowUpLeft size={18} className="term-card-arrow" />
              </Link>
              <FavoriteButton kind="term" id={`${year.number}:${term.key}`} label={term.label} />
            </article>
          );
        })}
      </div>
      {loading && <div className="catalog-loading"><BookOpen size={17} /> جارٍ تحميل بيانات المواد...</div>}
      <Link href="/" className="back-link"><ChevronLeft size={16} /> الرجوع للسنوات الدراسية</Link>
    </div>
  );
}
