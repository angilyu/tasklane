import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AppShell } from '@/components/shell/AppShell';
import { PageSpinner } from '@/components/PageSpinner';
import { Authenticated } from '@/components/shell/Authenticated';

// One lazily loaded chunk per product surface.
const HomePage = lazy(() => import('@/pages/HomePage'));
const MyTasksPage = lazy(() => import('@/pages/MyTasksPage'));
const InboxPage = lazy(() => import('@/pages/InboxPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const ProjectPage = lazy(() => import('@/pages/project/ProjectPage'));
const ReportingPage = lazy(() => import('@/pages/ReportingPage'));
const PortfoliosPage = lazy(() => import('@/pages/PortfoliosPage'));
const GoalsPage = lazy(() => import('@/pages/GoalsPage'));
const TeamPage = lazy(() => import('@/pages/TeamPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const AuthPage = lazy(() => import('@/pages/auth/AuthPage'));

function TaskPathRedirect() {
  const { projectId, view, taskId } = useParams();
  return <Navigate replace to={`/0/project/${projectId}/${view ?? 'list'}?task=${taskId}`} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate replace to="/0/home" />} />
      <Route path="/login" element={<Lazy el={<AuthPage mode="login" />} />} />
      <Route path="/signup" element={<Lazy el={<AuthPage mode="signup" />} />} />
      <Route
        path="/0"
        element={
          <Authenticated>
            <AppShell />
          </Authenticated>
        }
      >
        <Route index element={<Navigate replace to="home" />} />
        <Route path="home" element={<Lazy el={<HomePage />} />} />
        <Route path="my-tasks" element={<Navigate replace to="list" />} />
        <Route path="my-tasks/:view" element={<Lazy el={<MyTasksPage />} />} />
        <Route path="inbox" element={<Lazy el={<InboxPage />} />} />
        <Route path="search" element={<Lazy el={<SearchPage />} />} />
        <Route path="project/:projectId" element={<Lazy el={<ProjectPage />} />} />
        <Route path="project/:projectId/:view" element={<Lazy el={<ProjectPage />} />} />
        <Route path="project/:projectId/:view/task/:taskId" element={<TaskPathRedirect />} />
        <Route path="reporting" element={<Lazy el={<ReportingPage />} />} />
        <Route path="portfolios" element={<Lazy el={<PortfoliosPage />} />} />
        <Route path="goals" element={<Lazy el={<GoalsPage />} />} />
        <Route path="team/:teamId" element={<Lazy el={<TeamPage />} />} />
        <Route path="*" element={<Lazy el={<NotFoundPage />} />} />
      </Route>
      <Route path="*" element={<Navigate replace to="/0/home" />} />
    </Routes>
  );
}

function Lazy({ el }: { el: React.ReactNode }) {
  return <Suspense fallback={<PageSpinner />}>{el}</Suspense>;
}
