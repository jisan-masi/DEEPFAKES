/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ContentAnalysisView } from './components/ContentAnalysisView';
import { DashboardView } from './components/DashboardView';
import { FactCheckView } from './components/FactCheckView';
import { Sidebar } from './components/Sidebar';
import { SpreadSimulatorView } from './components/SpreadSimulatorView';
import { TopBar } from './components/TopBar';
import type { SectionId } from './types';

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingQuickText, setPendingQuickText] = useState<string | null>(null);
  const [offlineDemoMode, setOfflineDemoMode] = useState(false);

  const handleNavigate = (section: SectionId) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickInspectText = (text: string) => {
    setPendingQuickText(text);
    setActiveSection('analyze');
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
            <DashboardView
              onNavigate={handleNavigate}
              onQuickInspectText={handleQuickInspectText}
            />
          )}
          {activeSection === 'analyze' && (
            <ContentAnalysisView
              pendingQuickText={pendingQuickText}
              onConsumedQuickText={() => setPendingQuickText(null)}
              offlineDemoMode={offlineDemoMode}
              onToggleOfflineDemo={setOfflineDemoMode}
            />
          )}
          {activeSection === 'factcheck' && (
            <FactCheckView
              offlineDemoMode={offlineDemoMode}
              onToggleOfflineDemo={setOfflineDemoMode}
            />
          )}
          {activeSection === 'simulator' && <SpreadSimulatorView />}
        </main>
      </div>
    </div>
  );
}
