import { lazy, type ReactNode } from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router';
import { RequireAccount } from '@/features/account/RequireAccount';
import { Layout } from './Layout';
import { PageBoundary } from './LoadFailed';

const Home = lazy(() => import('@/features/home/Home'));
const BookHome = lazy(() => import('@/features/book/BookHome'));
const ReagentsHome = lazy(() => import('@/features/reagents/ReagentsHome'));
const CalcHome = lazy(() => import('@/features/calc/CalcHome'));
const LearnHome = lazy(() => import('@/features/calc/learn/LearnHome'));
const ProgressHome = lazy(() => import('@/features/progress/ProgressHome'));
const About = lazy(() => import('@/features/about/About'));
const Changelog = lazy(() => import('@/features/about/Changelog'));
const Credits = lazy(() => import('@/features/about/Credits'));
const NotFound = lazy(() => import('@/features/notfound/NotFound'));
const Settings = lazy(() => import('@/features/settings/Settings'));
const PracticePages = lazy(() => import('@/features/practice/PracticePages'));
const GuidePages = lazy(() => import('@/features/guides/GuidePages'));
const Inbox = lazy(() => import('@/features/feedback/Inbox'));
const Worksheets = lazy(() => import('@/features/worksheets/Worksheets'));
const Demo = lazy(() => import('@/features/demo/Demo'));
const Admin = lazy(() => import('@/features/admin/Admin'));
const Stats = lazy(() => import('@/features/stats/Stats'));
// Dev-only route; the ternary lets the production build drop the chunk entirely.
const Debug = import.meta.env.DEV ? lazy(() => import('@/features/debug/Debug')) : null;
// Review mode: on the dev server it edits source files; on the live site it is password-protected.
const Review = lazy(() => import('@/features/review/Review'));
const SignInPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.SignInPage })));
const VerifyPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.VerifyPage })));
const ResetPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.ResetPage })));
const Privacy = lazy(() => import('@/features/about/Privacy'));

/** Practice needs an account; the public pages around it do not. */
const signedIn = (page: ReactNode) => <RequireAccount>{page}</RequireAccount>;

export function App() {
  return (
    <BrowserRouter>
      <PageBoundary>
        <Routes>
          <Route element={<Layout />}>
            {/* Inside the layout, so the header and tabs stay when a page fails. */}
            <Route
              element={
                <PageBoundary>
                  <Outlet />
                </PageBoundary>
              }
            >
              <Route index element={<Home />} />
              <Route path="book/*" element={<BookHome />} />
              <Route path="reagents/*" element={signedIn(<ReagentsHome />)} />
              <Route path="learn" element={signedIn(<LearnHome />)} />
              <Route path="calc/*" element={signedIn(<CalcHome />)} />
              <Route path="progress" element={signedIn(<ProgressHome />)} />
              <Route path="about" element={<About />} />
              <Route path="changelog" element={<Changelog />} />
              <Route path="credits" element={<Credits />} />
              <Route path="settings" element={signedIn(<Settings />)} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="signin" element={<SignInPage />} />
              <Route path="verify" element={<VerifyPage />} />
              <Route path="reset" element={<ResetPage />} />
              {/* Public worked examples, one per question type (search-engine landing pages). */}
              <Route path="practice/*" element={<PracticePages />} />
              <Route path="guides/*" element={<GuidePages />} />
              {/* For teachers: printable GCSE sheets, no account needed. */}
              <Route path="worksheets" element={<Worksheets />} />
              {/* For showing people the app; not linked anywhere. */}
              <Route path="demo" element={<Demo />} />
              {/* The Admin tab, for accounts given one of the tools below. */}
              <Route path="admin/*" element={<Admin />} />
              {/* Private: the suggestions inbox (the Worker checks the account or the password). */}
              <Route path="inbox" element={<Inbox />} />
              {/* Private: user, country and usage totals (checked by the Worker too). */}
              <Route path="stats" element={<Stats />} />
              {Debug && <Route path="debug" element={<Debug />} />}
              <Route path="review" element={<Review />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </PageBoundary>
    </BrowserRouter>
  );
}
