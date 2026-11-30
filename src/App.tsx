/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AwarenessView } from './components/AwarenessView';
import { ContentAnalysisView } from './components/ContentAnalysisView';
import { DashboardView } from './components/DashboardView';
import { QuizView } from './components/QuizView';
import { Sidebar } from './components/Sidebar';
import { SpreadSimulatorView } from './components/SpreadSimulatorView';
import { TopBar } from './components/TopBar';
import type { SectionId } from './types';

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (section: SectionId) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAnalyze={() => handleNavigate('analyze')}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {activeSection === 'dashboard' && (
            <DashboardView onNavigate={handleNavigate} />
          )}
          {activeSection === 'analyze' && <ContentAnalysisView />}
          {activeSection === 'simulator' && <SpreadSimulatorView />}
          {activeSection === 'awareness' && <AwarenessView />}
          {activeSection === 'quiz' && <QuizView />}
        </main>
      </div>
    </div>
  );
}
