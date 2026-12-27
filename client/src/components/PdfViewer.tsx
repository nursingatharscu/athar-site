import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { AlertCircle, Download, ExternalLink, LayoutGrid, Loader2, Maximize2, Minimize2, Printer, ZoomIn, ZoomOut } from "lucide-react";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type Size = { w: number; h: number };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function useVisible(root: RefObject<HTMLElement | null>, margin: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { root: root.current, rootMargin: margin });
    observer.observe(el);
    return () => observer.disconnect();
  }, [root, margin]);
  return { ref, visible };
}

function PdfPage({ doc, num, scale, est, root }: { doc: pdfjs.PDFDocumentProxy; num: number; scale: number; est: Size; root: RefObject<HTMLElement | null> }) {
  const { ref, visible } = useVisible(root, "900px 0px");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [base, setBase] = useState<Size | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!visible) {
      canvas.width = 0;
      canvas.height = 0;
      return;
    }
    let dead = false;
    let task: pdfjs.RenderTask | null = null;
    (async () => {
      const page = await doc.getPage(num);
      if (dead) return;
      const unscaled = page.getViewport({ scale: 1 });
      setBase({ w: unscaled.width, h: unscaled.height });
      const viewport = page.getViewport({ scale });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      const canvasContext = canvas.getContext("2d");
      if (!canvasContext) return;
      task = page.render({ canvasContext, viewport, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined });
      await task.promise;
    })().catch((error: unknown) => {
      if ((error as Error)?.name !== "RenderingCancelledException") console.error(error);
    });
    return () => {
      dead = true;
      task?.cancel();
    };
  }, [visible, scale, doc, num]);

  const b = base ?? est;
  return (
    <div ref={ref} data-page={num} className="pdf-page" style={{ width: b.w * scale, height: b.h * scale }}>
      <canvas ref={canvasRef} />
    </div>
  );
}

function Thumb({ doc, num, est, active, root, onPick }: { doc: pdfjs.PDFDocumentProxy; num: number; est: Size; active: boolean; root: RefObject<HTMLElement | null>; onPick: (n: number) => void }) {
  const { ref, visible } = useVisible(root, "400px 0px");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!visible || done || !canvas) return;
    let dead = false;
    (async () => {
      const page = await doc.getPage(num);
      const width = 104;
      const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const canvasContext = canvas.getContext("2d");
      if (!canvasContext || dead) return;
      await page.render({ canvasContext, viewport }).promise;
      if (!dead) setDone(true);
    })().catch(() => undefined);
    return () => {
      dead = true;
    };
  }, [visible, done, doc, num]);
  return (
    <div ref={ref} className="pdf-thumb-wrap">
      <button type="button" className={`pdf-thumb ${active ? "is-active" : ""}`} onClick={() => onPick(num)} aria-label={`الصفحة ${num}`} aria-current={active} style={{ width: 104, height: (est.h / est.w) * 104 }}>
        <canvas ref={canvasRef} />
      </button>
      <span>{num}</span>
    </div>
  );
}

export default function PdfViewer({ url, title }: { url: string; title: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLElement>(null);
  const blobUrl = useRef<string | null>(null);
  const keepRatio = useRef<number | null>(null);

  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState(0);
  const [base, setBase] = useState<Size | null>(null);
  const [boxW, setBoxW] = useState(0);
  const [fit, setFit] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [current, setCurrent] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [thumbs, setThumbs] = useState(() => window.innerWidth >= 900);
  const [pseudoFs, setPseudoFs] = useState(false);
  const [isFs, setIsFs] = useState(false);

  // Load the document.
  useEffect(() => {
    let alive = true;
    setDoc(null);
    setError(false);
    setProgress(0);
    const task = pdfjs.getDocument({ url, isEvalSupported: false, enableXfa: false });
    task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
      if (total) setProgress(loaded / total);
    };
    task.promise
      .then(async (loaded) => {
        if (!alive) return void loaded.destroy();
        const first = await loaded.getPage(1);
        const viewport = first.getViewport({ scale: 1 });
        setBase({ w: viewport.width, h: viewport.height });
        setDoc(loaded);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
      void task.destroy();
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
      blobUrl.current = null;
    };
  }, [url]);

  // Track available width so "fit width" follows rotation and resizing.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setBoxW(el.clientWidth));
    observer.observe(el);
    setBoxW(el.clientWidth);
    return () => observer.disconnect();
  }, [doc]);

  const fitScale = base && boxW ? clamp((boxW - 24) / base.w, 0.3, 3) : 1;
  const scale = fit ? fitScale : zoom;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && keepRatio.current != null) {
      el.scrollTop = keepRatio.current * el.scrollHeight;
      keepRatio.current = null;
    }
  }, [scale]);

  const zoomTo = (next: number) => {
    const el = scrollRef.current;
    if (el) keepRatio.current = el.scrollTop / Math.max(1, el.scrollHeight);
    setFit(false);
    setZoom(clamp(next, 0.3, 4));
  };

  const goTo = useCallback((n: number) => {
    const el = scrollRef.current;
    const target = el?.querySelector<HTMLElement>(`[data-page="${n}"]`);
    if (el && target) el.scrollTo({ top: target.offsetTop - 8, behavior: "smooth" });
  }, []);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const mid = el.scrollTop + el.clientHeight * 0.35;
    let page = 1;
    for (let i = 0; i < el.children.length; i += 1) {
      if ((el.children[i] as HTMLElement).offsetTop <= mid) page = i + 1;
      else break;
    }
    setCurrent(page);
    setPageInput(String(page));
  }, []);

  const bytesUrl = async () => {
    if (blobUrl.current) return blobUrl.current;
    if (!doc) throw new Error("not ready");
    const data = await doc.getData();
    blobUrl.current = URL.createObjectURL(new Blob([data as BlobPart], { type: "application/pdf" }));
    return blobUrl.current;
  };

  const download = async () => {
    try {
      const href = await bytesUrl();
      const link = document.createElement("a");
      link.href = href;
      link.download = `${title}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      window.open(url, "_blank", "noopener");
    }
  };

  const print = async () => {
    try {
      const href = await bytesUrl();
      const frame = document.createElement("iframe");
      frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      frame.src = href;
      frame.onload = () => {
        try {
          frame.contentWindow?.focus();
          frame.contentWindow?.print();
        } catch {
          window.open(href, "_blank", "noopener");
        }
        window.setTimeout(() => frame.remove(), 120_000);
      };
      document.body.appendChild(frame);
    } catch {
      (window as unknown as { showToast?: (m: string) => void }).showToast?.("تعذرت الطباعة من هنا. نزّل الملف واطبعه من جهازك.");
    }
  };

  // Fullscreen: native where available, otherwise a full-viewport overlay (iPhone Safari).
  useEffect(() => {
    const sync = () => setIsFs(Boolean(document.fullscreenElement || (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);
  useEffect(() => {
    if (!pseudoFs) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setPseudoFs(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [pseudoFs]);

  const toggleFullscreen = () => {
    const el = rootRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const d = document as Document & { webkitExitFullscreen?: () => void };
    if (pseudoFs) return setPseudoFs(false);
    if (isFs) return void (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => setPseudoFs(true));
    else if (el?.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else setPseudoFs(true);
  };
  const fullscreenOn = isFs || pseudoFs;

  const count = doc?.numPages ?? 0;
  const pages = Array.from({ length: count }, (_, i) => i + 1);

  return (
    <div ref={rootRef} className={`pdf-viewer${pseudoFs ? " is-pseudo-fs" : ""}`}>
      <div className="pdf-toolbar" dir="rtl">
        <button type="button" onClick={() => setThumbs((v) => !v)} className={thumbs ? "on" : ""} aria-label="الصفحات المصغرة" title="الصفحات المصغرة"><LayoutGrid size={18} /></button>
        <span className="pdf-sep" />
        <button type="button" onClick={() => zoomTo(scale / 1.25)} aria-label="تصغير" title="تصغير" disabled={!doc}><ZoomOut size={18} /></button>
        <span className="pdf-zoom" aria-live="polite">{Math.round(scale * 100)}%</span>
        <button type="button" onClick={() => zoomTo(scale * 1.25)} aria-label="تكبير" title="تكبير" disabled={!doc}><ZoomIn size={18} /></button>
        <button type="button" onClick={() => setFit(true)} className={`pdf-fit ${fit ? "on" : ""}`} disabled={!doc}>ملاءمة العرض</button>
        <span className="pdf-sep" />
        <label className="pdf-pager" dir="ltr">
          <input inputMode="numeric" value={pageInput} onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && goTo(clamp(Number(pageInput) || 1, 1, count || 1))} onBlur={() => setPageInput(String(current))} aria-label="رقم الصفحة" disabled={!doc} />
          <span>/ {count || "–"}</span>
        </label>
        <span className="pdf-spacer" />
        <button type="button" onClick={() => void print()} aria-label="طباعة" title="طباعة" disabled={!doc}><Printer size={18} /></button>
        <button type="button" onClick={() => void download()} aria-label="تحميل" title="تحميل" disabled={!doc}><Download size={18} /></button>
        <button type="button" onClick={toggleFullscreen} aria-label={fullscreenOn ? "إغلاق ملء الشاشة" : "ملء الشاشة"} title={fullscreenOn ? "إغلاق ملء الشاشة" : "ملء الشاشة"}>{fullscreenOn ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
      </div>
      {!doc && !error && <div className="pdf-progress" role="progressbar" aria-label="تحميل الملف"><i style={{ width: `${Math.max(6, progress * 100)}%` }} /></div>}

      <div className="pdf-body">
        {thumbs && doc && base && (
          <aside ref={thumbsRef} className="pdf-thumbs" aria-label="الصفحات المصغرة">
            {pages.map((n) => <Thumb key={n} doc={doc} num={n} est={base} active={n === current} root={thumbsRef} onPick={(page) => { goTo(page); if (window.innerWidth < 700) setThumbs(false); }} />)}
          </aside>
        )}
        <div ref={scrollRef} className="pdf-pages" dir="ltr" onScroll={onScroll}>
          {error && (
            <div className="pdf-state" dir="rtl" role="alert">
              <AlertCircle size={26} />
              <strong>تعذّر عرض الملف داخل الموقع</strong>
              <span>ممكن يكون الرابط مش PDF مباشر أو مش متاح للعرض.</span>
              <a className="reader-open" href={url} target="_blank" rel="noreferrer">فتح الملف مباشرة <ExternalLink size={16} /></a>
            </div>
          )}
          {!doc && !error && <div className="pdf-state" dir="rtl"><Loader2 size={26} className="pdf-spin" /><span>جاري تحميل الملف...</span></div>}
          {doc && base && pages.map((n) => <PdfPage key={n} doc={doc} num={n} scale={scale} est={base} root={scrollRef} />)}
        </div>
      </div>
    </div>
  );
}
