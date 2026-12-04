import type { GithubError } from '../lib/github/client';

interface Props {
  error: GithubError | Error;
  onRetry?: () => void;
}

function messageFor(error: GithubError | Error): { headline: string; detail: string } {
  if ('kind' in error) {
    switch (error.kind) {
      case 'not_found':
        return {
          headline: 'Repository not found.',
          detail: 'Check the owner and name, or make sure the repository is public.',
        };
      case 'unauthorized':
        return {
          headline: 'Access denied.',
          detail: error.message,
        };
      case 'rate_limited':
        return {
          headline: 'Out of API calls.',
          detail: 'Add a fine-grained token with Contents read access to continue.',
        };
      case 'empty_repo':
        return {
          headline: 'Only the mausoleum stands.',
          detail: 'This repository has no branches beyond the default.',
        };
      default:
        return { headline: 'Survey failed.', detail: error.message };
    }
  }
  return { headline: 'Survey failed.', detail: error.message };
}

export function ErrorState({ error, onRetry }: Props) {
  const { headline, detail } = messageFor(error);
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center px-4">
      <div className="font-['Libre_Caslon_Display'] text-[#7B2026] text-lg">{headline}</div>
      <p className="text-xs text-[#8A8577] max-w-sm">{detail}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 px-4 py-2 text-xs uppercase tracking-wider border border-[#E8E0CC]/30 text-[#8A8577] rounded hover:text-[#E8E0CC] hover:border-[#E8E0CC]/60 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}
