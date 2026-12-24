import { Link, useRoute } from "wouter";
import { AlertCircle, ArrowRight, ArrowUpLeft, BookOpen, ChevronLeft } from "lucide-react";
import FavoriteButton from "@/components/FavoriteButton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getAcademicYear, getTermInfo, makeTermFavoriteId } from "@/lib/academic";

export default function TermPage() {
  const [, params] = useRoute("/years/:year/:term");
  const { subjects, summaries, loading, loadError, refresh } = useWorkspace();
  const year = getAcademicYear(Number(params?.year));
  const term = year && params?.term ? getTermInfo(year.number, params.term) : undefined;

  if (!year || !term) return <div className="content-state">الفصل الدراسي غير متاح. <Link href="/">ارجع للرئيسية</Link></div>;

  const items = subjects.filter((subject) => subject.academic_year === year.number && subject.term === term.key);
  return (
    <div className="content-page catalog-page">
      <div className="breadcrumbs"><Link href="/">الرئيسية</Link><ChevronLeft size={14} /><Link href={`/years/${year.number}`}>{year.label}</Link><ChevronLeft size={14} /><span>{term.label}</span></div>
      <div className="page-title-block term-title-block"><div><span className="section-kicker">{year.label}</span><h1>{term.label}</h1><p>اختَر مادة لعرض موضوعاتها وروابط تلخيصاتها.</p></div><FavoriteButton kind="term" id={makeTermFavoriteId(year.number, term.key)} label={term.label} /></div>
      <div className="topic-count"><BookOpen size={17} /> {items.length} مادة · {summaries.filter((summary) => items.some((subject) => subject.id === summary.subject_id)).length} موضوع</div>
      {loadError && <div className="home-data-error" role="alert"><AlertCircle size={18} /><span>{loadError}</span><button type="button" onClick={() => void refresh()}>إعادة المحاولة</button></div>}
      {items.length ? <div className="subject-list term-subject-list">{items.map((subject, index) => {
        const count = summaries.filter((summary) => summary.subject_id === subject.id).length;
        return (
          <article className="subject-card" key={subject.id}>
            <Link href={`/subjects/${subject.id}`} className="subject-card-link">
              <span className="subject-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="subject-card-copy"><strong>{subject.name}</strong><small>{count ? `${count} تلخيصات متاحة` : "المحتوى يُضاف قريبًا"}</small></span>
              <span className="subject-arrow"><ArrowUpLeft size={18} /></span>
            </Link>
            <FavoriteButton kind="subject" id={subject.id} label={`مادة ${subject.name}`} />
          </article>
        );
      })}</div> : loading ? <div className="catalog-loading"><BookOpen size={17} /> جارٍ تحميل المواد...</div> : <div className="recent-empty subject-empty"><div className="empty-icon"><BookOpen size={23} /></div><div><strong>لا توجد مواد مضافة لهذا الفصل بعد</strong><p>ستظهر المواد هنا بعد إضافتها من لوحة الإدارة.</p></div></div>}
      <Link href={`/years/${year.number}`} className="back-link"><ArrowRight size={16} /> الرجوع إلى فصول {year.label}</Link>
    </div>
  );
}
