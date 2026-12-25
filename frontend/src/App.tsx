import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Navigation } from "./components/Navigation";
import { Landing } from "./pages/Landing";
import { NotFound } from "./pages/NotFound";

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Navigation />
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
