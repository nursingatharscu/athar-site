import { useState } from "react";
import { Link, useRoute } from "wouter";
import { AlertCircle, ArrowRight, BookOpen, ChevronLeft } from "lucide-react";
import FavoriteButton from "@/components/FavoriteButton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getAcademicYear, getTermInfo } from "@/lib/academic";
import { SummaryCard } from "@/pages/Home";

export default function SubjectPage() {
  const [, params] = useRoute("/subjects/:id");
  const { subjects, summaries, loading, loadError, refresh } = useWorkspace();
  const [category, setCategory] = useState("");
  const subject = subjects.find((item) => item.id === params?.id);
  if (!subject) return <div className="content-state">{loading ? "لحظة بنحمّل المادة..." : "المادة غير متاحة."} <Link href="/">ارجع للرئيسية</Link></div>;

  const year = getAcademicYear(subject.academic_year);
  const term = getTermInfo(subject.academic_year, subject.term);
  const items = summaries.filter((item) => item.subject_id === subject.id).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const categories = [...new Set(items.map((item) => item.category).filter(Boolean))];
  const shown = category ? items.filter((item) => item.category === category) : items;
  const newest = new Set([...items].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)).slice(0, 4).map((item) => item.id));
  return (
    <div className="content-page subject-page">
      <div className="breadcrumbs"><Link href="/">الرئيسية</Link><ChevronLeft size={14} /><Link href={`/years/${subject.academic_year}`}>{year?.label ?? "السنة الدراسية"}</Link><ChevronLeft size={14} /><Link href={`/years/${subject.academic_year}/${subject.term}`}>{term?.label ?? "الفصل الدراسي"}</Link><ChevronLeft size={14} /><span>{subject.name}</span></div>
      <div className="page-title-block subject-title-block"><div><span className="section-kicker">{year?.label} · {term?.label}</span><h1>{subject.name}</h1><p>اختَر الموضوع، وافتح ملخصه مباشرة على Google Drive.</p></div><FavoriteButton kind="subject" id={subject.id} label={`مادة ${subject.name}`} /></div>
      <div className="topic-count"><BookOpen size={17} /> {items.length} موضوع متاح</div>
      {categories.length > 0 && <div className="category-filter" role="group" aria-label="تصنيف التلخيصات"><button type="button" className={category ? "" : "is-active"} onClick={() => setCategory("")}>الكل</button>{categories.map((name) => <button key={name} type="button" className={category === name ? "is-active" : ""} onClick={() => setCategory(name)}>{name}</button>)}</div>}
      {loadError ? <div className="home-data-error" role="alert"><AlertCircle size={18} /><span>{loadError}</span><button type="button" onClick={() => void refresh()}>إعادة المحاولة</button></div> : items.length ? <div className="recent-list">{shown.map((item) => <SummaryCard key={item.id} summary={item} subject={subject} isNew={newest.has(item.id)} />)}</div> : <div className="recent-empty subject-empty"><div className="empty-icon"><BookOpen size={23} /></div><div><strong>لسه مفيش تلخيصات مضافة للمادة دي</strong><p>هنعرضها هنا أول ما يتم إضافتها.</p></div></div>}
      <Link href={`/years/${subject.academic_year}/${subject.term}`} className="back-link"><ArrowRight size={16} /> الرجوع إلى مواد الفصل</Link>
    </div>
  );
}
