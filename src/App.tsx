import { useState, useCallback } from 'react';
import type { Cemetery } from './lib/types';
import { demoCemetery } from './data/demoCemetery';
import { loadCemetery } from './lib/github/loader';
import { getRateLimit } from './lib/github/client';
import type { GithubError } from './lib/github/client';
import type { LoadProgress } from './lib/github/loader';
import { Header } from './components/Header';
import { RepoInput } from './components/RepoInput';
import { CemeteryPlan } from './components/CemeteryPlan';
import { DeathCertificate } from './components/DeathCertificate';
import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';

type AppState =
  | { kind: 'demo' }
  | { kind: 'loading'; progress: LoadProgress }
  | { kind: 'loaded'; cemetery: Cemetery }
  | { kind: 'error'; error: GithubError | Error };

function highestDecay(cemetery: Cemetery): string | null {
  const plots = cemetery.plots.filter((p) => p.state !== 'mausoleum');
  if (!plots.length) return null;
  return plots.reduce((a, b) => (a.decay >= b.decay ? a : b)).name;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>({ kind: 'demo' });
  const [selectedName, setSelectedName] = useState<string | null>(
    () => highestDecay(demoCemetery)
  );
  const [rateLimit, setRateLimit] = useState(getRateLimit);
  const [lastRepo, setLastRepo] = useState('');

  const cemetery: Cemetery =
    appState.kind === 'loaded' ? appState.cemetery : demoCemetery;

  const handleLoad = useCallback(async (repo: string) => {
    setLastRepo(repo);
    setAppState({
      kind: 'loading',
      progress: { stage: 'Starting survey', done: 0, total: 0 },
    });

    try {
      const result = await loadCemetery(repo, (p) => {
        setAppState({ kind: 'loading', progress: p });
        setRateLimit(getRateLimit());
      });
      setRateLimit(getRateLimit());
      setSelectedName(highestDecay(result));
      setAppState({ kind: 'loaded', cemetery: result });
    } catch (err) {
      setRateLimit(getRateLimit());
      setAppState({ kind: 'error', error: err as GithubError | Error });
    }
  }, []);

  const handleDemo = useCallback(() => {
    setSelectedName(highestDecay(demoCemetery));
    setAppState({ kind: 'demo' });
  }, []);

  const selectedPlot =
    cemetery.plots.find((p) => p.name === selectedName) ?? null;

  return (
    <div className="min-h-screen bg-[#0F0E0C] text-[#E8E0CC] font-['Libre_Caslon_Text']">
      <div className="max-w-[1280px] mx-auto px-4 py-6">
        <Header cemetery={cemetery} />

        <RepoInput
          onLoad={handleLoad}
          onDemo={handleDemo}
          loading={appState.kind === 'loading'}
          rateLimit={rateLimit}
        />

        {appState.kind === 'loading' && (
          <LoadingState progress={appState.progress} />
        )}

        {appState.kind === 'error' && (
          <ErrorState
            error={appState.error}
            onRetry={lastRepo ? () => handleLoad(lastRepo) : undefined}
          />
        )}

        {(appState.kind === 'demo' || appState.kind === 'loaded') && (
          <div className="flex flex-col lg:flex-row gap-6">
            <main className="flex-1 min-w-0">
              <CemeteryPlan
                cemetery={cemetery}
                selectedName={selectedName}
                onSelect={setSelectedName}
              />
            </main>
            <aside className="lg:w-72 xl:w-80 shrink-0">
              <DeathCertificate plot={selectedPlot} />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
