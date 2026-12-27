import { createRoot } from "react-dom/client";
import PdfViewer from "./components/PdfViewer";

export function mountPdf(el: HTMLElement, url: string, title: string) {
  const root = createRoot(el);
  root.render(<PdfViewer url={url} title={title} />);
  return () => root.unmount();
}
