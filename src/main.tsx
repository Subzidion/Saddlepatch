import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router';
import { Layout } from './components/Layout';
import { GuidePage } from './pages/GuidePage';
import { CardPage } from './pages/CardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import '../design/tokens.css';
import '../design/components/bundle.css';
import './styles.css';

// Old /guide/:slug links point at /cards/:slug now.
function OldCardRedirect() {
  const { slug = '' } = useParams();
  return <Navigate to={`/cards/${slug}`} replace />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<GuidePage />} />
          <Route path="cards/:slug" element={<CardPage />} />
          <Route path="guide" element={<Navigate to="/" replace />} />
          <Route path="guide/:slug" element={<OldCardRedirect />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
