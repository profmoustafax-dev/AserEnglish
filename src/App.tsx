import { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { parseDrop } from './aser/contract';
import { GuidedMissionHost } from './aser/GuidedMissionHost';
import { ScreenContextProvider } from './context/ScreenContext';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { AskTutorDrawer } from './components/AskTutorDrawer';
import { MyPlanDrawer } from './components/MyPlanDrawer';
import { CockpitPage } from './pages/CockpitPage';
import { LibraryPage } from './pages/LibraryPage';
import { MissionPage } from './pages/MissionPage';
import { RescuePage } from './pages/RescuePage';
import { MockPage } from './pages/MockPage';
import { MirrorHubPage } from './pages/MirrorHubPage';
import { MirrorExamPage } from './pages/MirrorExamPage';

function AppShell() {
  const [tutorOpen, setTutorOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col">
      <TopBar
        onOpenTutor={() => {
          setPlanOpen(false);
          setTutorOpen(true);
        }}
        onOpenPlan={() => {
          setTutorOpen(false);
          setPlanOpen(true);
        }}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-4 sm:pt-6 pb-24 md:pb-10">
        <Routes>
          <Route path="/" element={<CockpitPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/mission/:id" element={<MissionPage />} />
          <Route path="/rescue/:toolId" element={<RescuePage />} />
          <Route path="/mock" element={<MockPage />} />
          <Route path="/mirrors" element={<MirrorHubPage />} />
          <Route path="/mirrors/:examId" element={<MirrorExamPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <BottomNav />

      <AskTutorDrawer open={tutorOpen} onClose={() => setTutorOpen(false)} />
      <MyPlanDrawer open={planOpen} onClose={() => setPlanOpen(false)} />
    </div>
  );
}

export default function App() {
  if (parseDrop(window.location.search)) {
    return <GuidedMissionHost />;
  }
  return (
    <HashRouter>
      <ScreenContextProvider>
        <AppShell />
      </ScreenContextProvider>
    </HashRouter>
  );
}
