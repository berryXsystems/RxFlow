import { Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { Placeholder } from './components/Placeholder';
import { Skeleton } from './components/ui';
import { AREAS, fullPath } from './nav';
import { SCREENS, EXTRA, BARE, prefetchScreens } from './screens';
import Login from './pages/Login';
import { useUI } from './store/ui';
import { Tour } from './components/Tour';

function Loading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-10 w-72" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      <Skeleton className="h-72" />
    </div>
  );
}

export default function App() {
  const loggedIn = useUI((s) => s.loggedIn);
  useEffect(() => prefetchScreens(), []);
  const routes = AREAS.flatMap((a) => a.items.filter((it) => !it.external).map((it) => fullPath(a, it)));
  const MRApp = EXTRA['/mr-app'];
  return (
    <>
    <Tour />
    <Routes>
      <Route path="/" element={<Navigate to={loggedIn ? '/home' : '/login'} replace />} />
      <Route path="/login" element={<Login />} />
      {Object.entries(BARE).map(([p, C]) => <Route key={p} path={p} element={<Suspense fallback={null}><C /></Suspense>} />)}
      {MRApp && <Route path="/mr-app/*" element={<Suspense fallback={null}><MRApp /></Suspense>} />}
      <Route element={<AppShell />}>
        {routes.map((p) => {
          const C = SCREENS[p];
          return <Route key={p} path={p} element={C ? <Suspense fallback={<Loading />}><C /></Suspense> : <Placeholder />} />;
        })}
        {Object.entries(EXTRA).filter(([p]) => p !== '/mr-app').map(([p, C]) => <Route key={p} path={p} element={<Suspense fallback={<Loading />}><C /></Suspense>} />)}
        {!MRApp && <Route path="/mr-app" element={<Placeholder />} />}
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
    </>
  );
}
