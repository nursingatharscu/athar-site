import { BookOpen, Heart, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { DEFAULT_ABOUT as about } from "@/lib/catalog";

export default function AboutPage() {
  return (
    <div className="about-page content-page">
      <div className="about-intro">
        <span className="section-kicker">حكاية أثر</span>
        <h1>{about.title}</h1>
        <p className="about-lead">{about.intro}</p>
        <div className="about-signature"><span className="signature-avatar">أ</span><span><strong>MR Eslam Ashraf</strong><small>مؤسس منصة أثر</small></span></div>
      </div>
      <div className="about-visual" aria-label="صور من صفحة عن Eslam">
                  <div className="about-placeholder"><div className="placeholder-sun" /><BookOpen size={58} strokeWidth={1.1} /><span>نتعلّم معًا<br />ونترك أثرًا</span><i>✳</i></div>
        <div className="about-note"><Sparkles size={17} /><span>كل مشاركة صغيرة<br />تصنع فرقًا كبيرًا</span></div>
      </div>
      <section className="about-story">
        <div className="story-heading"><span className="story-icon"><Heart size={20} /></span><div><span className="section-kicker">ليه «أثر»؟</span><h2>المعرفة تكبر لما نتشاركها</h2></div></div>
        <p>{about.story}</p>
        <Link href="/" className="story-cta">اكتشف الملخصات <span>←</span></Link>
      </section>
    </div>
  );
}
