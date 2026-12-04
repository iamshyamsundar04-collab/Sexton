import { useState } from 'react';
import { demoCemetery } from './data/demoCemetery';
import { Header } from './components/Header';
import { CemeteryPlan } from './components/CemeteryPlan';
import { DeathCertificate } from './components/DeathCertificate';

/** Select highest-decay plot on load */
function defaultSelected(): string | null {
  const plots = demoCemetery.plots.filter((p) => p.state !== 'mausoleum');
  if (plots.length === 0) return null;
  return plots.reduce((a, b) => (a.decay >= b.decay ? a : b)).name;
}

export default function App() {
  const [selectedName, setSelectedName] = useState<string | null>(defaultSelected);
  const cemetery = demoCemetery;
  const selectedPlot = cemetery.plots.find((p) => p.name === selectedName) ?? null;

  return (
    <div className="min-h-screen bg-[#0F0E0C] text-[#E8E0CC] font-['Libre_Caslon_Text']">
      <div className="max-w-[1280px] mx-auto px-4 py-6">
        <Header cemetery={cemetery} />

        {/* Two-column layout */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Cemetery plan ~70% */}
          <main className="flex-1 min-w-0">
            <CemeteryPlan
              cemetery={cemetery}
              selectedName={selectedName}
              onSelect={setSelectedName}
            />
          </main>

          {/* Death Certificate rail ~30% */}
          <aside className="lg:w-72 xl:w-80 shrink-0">
            <DeathCertificate plot={selectedPlot} />
          </aside>
        </div>
      </div>
    </div>
  );
}
