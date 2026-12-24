import { lazy, Suspense } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import SiteLayout from "@/components/SiteLayout";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import NotFound from "@/pages/NotFound";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Home from "@/pages/Home";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";

const SubjectPage = lazy(() => import("@/pages/SubjectPage"));
const AcademicYearPage = lazy(() => import("@/pages/AcademicYearPage"));
const TermPage = lazy(() => import("@/pages/TermPage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));

function RouteLoading() {
  return <div className="admin-loading" role="status">جارٍ تجهيز الصفحة...</div>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/years/:year/:term"><Suspense fallback={<RouteLoading />}><TermPage /></Suspense></Route>
      <Route path="/years/:year"><Suspense fallback={<RouteLoading />}><AcademicYearPage /></Suspense></Route>
      <Route path="/subjects/:id"><Suspense fallback={<RouteLoading />}><SubjectPage /></Suspense></Route>
      <Route path="/about"><Suspense fallback={<RouteLoading />}><AboutPage /></Suspense></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <WorkspaceProvider>
          <TooltipProvider>
            <Toaster />
            <SiteLayout><Router /></SiteLayout>
          </TooltipProvider>
        </WorkspaceProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
