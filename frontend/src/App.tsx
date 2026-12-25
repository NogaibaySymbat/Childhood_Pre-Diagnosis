import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { CheckProvider } from "./CheckContext";
import { Navigation } from "./components/Navigation";
import { Analysis } from "./pages/Analysis";
import { Assistant } from "./pages/Assistant";
import { Booked } from "./pages/Booked";
import { ChildStep } from "./pages/ChildStep";
import { Doctors } from "./pages/Doctors";
import { Emergency } from "./pages/Emergency";
import { Landing } from "./pages/Landing";
import { NotFound } from "./pages/NotFound";
import { QuestionsStep } from "./pages/QuestionsStep";
import { Record } from "./pages/Record";
import { Result } from "./pages/Result";
import { SymptomsStep } from "./pages/SymptomsStep";

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <CheckProvider>
      <Navigation />
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/check/child" element={<ChildStep />} />
          <Route path="/check/symptoms" element={<SymptomsStep />} />
          <Route path="/check/questions" element={<QuestionsStep />} />
          <Route path="/check/analysis" element={<Analysis />} />
          <Route path="/check/result" element={<Result />} />
          <Route path="/emergency" element={<Emergency />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/booked" element={<Booked />} />
          <Route path="/record" element={<Record />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </CheckProvider>
  );
}
