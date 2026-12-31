import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Nav from './components/Nav';
import Home, { scrollToSection } from './pages/Home';
import Photography from './pages/Photography';
import useParallax from './hooks/useParallax';
import './styles/global.css';

// The system case studies carry the 3D library; load them only when visited.
const PaymentsPage = lazy(() => import('./pages/systems/PaymentsPage'));
const SupportBotPage = lazy(() => import('./pages/systems/SupportBotPage'));

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [section, setSection] = useState('home');
  // While a nav-triggered smooth scroll runs, ignore the scroll spy so the
  // lens goes straight to the chosen tab instead of visiting each one.
  const spyLock = useRef(0);

  useParallax(location.pathname);

  useEffect(() => {
    if (!location.state?.to) window.scrollTo(0, 0);
  }, [location.pathname, location.state]);

  const onHome = location.pathname === '/';
  const active = onHome ? section : location.pathname.startsWith('/work') ? 'work' : 'photography';

  const onSelect = useCallback(
    (id) => {
      if (onHome) {
        setSection(id);
        spyLock.current = Date.now() + 1000;
        scrollToSection(id);
      } else if (id === 'photography' && location.pathname === '/photography') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (id === 'photography') {
        navigate('/photography');
      } else {
        setSection(id);
        navigate('/', { state: { to: id } });
      }
    },
    [onHome, navigate, location.pathname]
  );

  return (
    <>
      <Nav active={active} onSelect={onSelect} />
      <Routes>
        <Route path="/" element={<Home onSection={setSection} lockRef={spyLock} />} />
        <Route path="/photography" element={<Photography />} />
        <Route
          path="/work/payments"
          element={
            <Suspense fallback={<div className="page-loading" />}>
              <PaymentsPage />
            </Suspense>
          }
        />
        <Route
          path="/work/support-bot"
          element={
            <Suspense fallback={<div className="page-loading" />}>
              <SupportBotPage />
            </Suspense>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <Shell />
    </Router>
  );
}
