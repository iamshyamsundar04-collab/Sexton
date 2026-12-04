import { useState } from 'react';
import { saveToken, clearToken, hasToken, getRateLimit } from '../lib/github/client';
import type { RateLimit } from '../lib/github/client';

interface Props {
  onLoad: (repo: string) => void;
  onDemo: () => void;
  loading: boolean;
  rateLimit: RateLimit;
}

export function RepoInput({ onLoad, onDemo, loading, rateLimit }: Props) {
  const [repo, setRepo] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenSaved, setTokenSaved] = useState(hasToken());
  const [showToken, setShowToken] = useState(false);

  function handleSaveToken() {
    if (tokenInput.trim()) {
      saveToken(tokenInput.trim());
      setTokenSaved(true);
      setTokenInput('');
      setShowToken(false);
    }
  }

  function handleClearToken() {
    clearToken();
    setTokenSaved(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (repo.trim()) onLoad(repo.trim());
  }

  const ratePct = Math.round((rateLimit.remaining / rateLimit.limit) * 100);
  const rateLow = rateLimit.remaining < 10;

  return (
    <div className="border border-[#E8E0CC]/20 p-4 rounded mb-6 space-y-3">
      {/* Repo form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={repo}
          onChange={(e) => setRepo(e.target.value)}
          placeholder="owner/repo or github.com/owner/repo"
          className="flex-1 bg-[#1a1915] border border-[#E8E0CC]/20 rounded px-3 py-2 font-mono text-xs text-[#E8E0CC] placeholder-[#8A8577] focus:outline-none focus:border-[#D8A54A]"
          disabled={loading}
          aria-label="GitHub repository"
        />
        <button
          type="submit"
          disabled={loading || !repo.trim()}
          className="px-4 py-2 text-xs uppercase tracking-wider font-['Libre_Caslon_Text'] text-[#0F0E0C] bg-[#E8E0CC] rounded hover:bg-[#D8A54A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Surveying…' : 'Survey'}
        </button>
        <button
          type="button"
          onClick={onDemo}
          disabled={loading}
          className="px-4 py-2 text-xs uppercase tracking-wider font-['Libre_Caslon_Text'] border border-[#E8E0CC]/30 text-[#8A8577] rounded hover:text-[#E8E0CC] hover:border-[#E8E0CC]/60 disabled:opacity-40 transition-colors"
        >
          Demo cemetery
        </button>
      </form>

      {/* Token row */}
      <div className="flex items-center gap-3 flex-wrap">
        {tokenSaved ? (
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[#5F8B78]">Token active</span>
            <button
              onClick={handleClearToken}
              className="text-[10px] text-[#8A8577] hover:text-[#7B2026] underline"
            >
              Clear
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowToken((v) => !v)}
              className="text-[10px] text-[#8A8577] hover:text-[#D8A54A] underline"
            >
              {showToken ? 'Hide token' : 'Add token (rites + private repos)'}
            </button>
          </div>
        )}

        {/* Rate limit */}
        <div className="flex items-center gap-2 ml-auto">
          <span className={`text-[10px] uppercase tracking-wider ${rateLow ? 'text-[#7B2026]' : 'text-[#8A8577]'}`}>
            {rateLimit.remaining} / {rateLimit.limit} API calls
          </span>
          <div className="w-16 h-0.5 bg-[#1a1915] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${ratePct}%`,
                backgroundColor: rateLow ? '#7B2026' : '#8A8577',
              }}
            />
          </div>
        </div>
      </div>

      {/* Token input */}
      {showToken && !tokenSaved && (
        <div className="flex gap-2">
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="github_pat_…"
            className="flex-1 bg-[#1a1915] border border-[#E8E0CC]/20 rounded px-3 py-2 font-mono text-xs text-[#E8E0CC] placeholder-[#8A8577] focus:outline-none focus:border-[#D8A54A]"
            aria-label="GitHub personal access token"
          />
          <button
            onClick={handleSaveToken}
            disabled={!tokenInput.trim()}
            className="px-4 py-2 text-xs uppercase tracking-wider font-['Libre_Caslon_Text'] border border-[#5F8B78]/50 text-[#5F8B78] rounded hover:bg-[#5F8B78]/10 disabled:opacity-40 transition-colors"
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}
