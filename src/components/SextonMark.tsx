/** Headstone whose top edge forks like a git branch */
export function SextonMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Stone body */}
      <rect x="6" y="14" width="20" height="14" rx="1" stroke="#E8E0CC" strokeWidth="1.2" />
      {/* Arch top */}
      <path d="M6 14 Q6 6 16 4 Q26 6 26 14" stroke="#E8E0CC" strokeWidth="1.2" fill="none" />
      {/* Git fork: two branches from top */}
      <line x1="16" y1="4" x2="16" y2="0" stroke="#D8A54A" strokeWidth="1.2" />
      <line x1="16" y1="2" x2="11" y2="0" stroke="#D8A54A" strokeWidth="1.2" />
      <line x1="16" y1="2" x2="21" y2="0" stroke="#D8A54A" strokeWidth="1.2" />
      {/* Circle nodes */}
      <circle cx="11" cy="0" r="1.3" fill="#D8A54A" />
      <circle cx="21" cy="0" r="1.3" fill="#D8A54A" />
      <circle cx="16" cy="4" r="1.3" fill="#D8A54A" />
    </svg>
  );
}
