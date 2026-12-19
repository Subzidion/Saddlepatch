import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router';
import { SessionProvider } from './atproto/session';
import { Layout } from './components/Layout';
import { cardPath, system } from './guide/data';
import { GuidePage } from './pages/GuidePage';
import { CardPage } from './pages/CardPage';
import { CollectorPage } from './pages/CollectorPage';
import { SignInPage } from './pages/SignInPage';
import { NotFoundPage } from './pages/NotFoundPage';
import '../design/tokens.css';
import '../design/components/bundle.css';
import './styles.css';

// Old /guide/:slug and /cards/:slug links point at /orca/:slug now.
function OldCardRedirect() {
  const { slug = '' } = useParams();
  return <Navigate to={cardPath(slug)} replace />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <SessionProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<GuidePage />} />
          <Route path={`${system.id}/:slug`} element={<CardPage />} />
          <Route path={system.id} element={<Navigate to="/" replace />} />
          <Route path="cards/:slug" element={<OldCardRedirect />} />
          <Route path="u/:handle" element={<CollectorPage />} />
          <Route path="signin" element={<SignInPage />} />
          <Route path="guide" element={<Navigate to="/" replace />} />
          <Route path="guide/:slug" element={<OldCardRedirect />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
);
