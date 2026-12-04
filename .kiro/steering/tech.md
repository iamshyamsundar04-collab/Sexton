---
inclusion: always
---
# Tech
- Vite + React 18 + TypeScript (strict) + Tailwind CSS. No backend. Static deploy on Vercel.
- GitHub REST API called with fetch from the browser. Token is optional, kept in sessionStorage only, never logged, never sent anywhere except api.github.com.
- Without a token: read-only mode for public repos (respect the 60 req/hour limit; show remaining quota).
- Tests: Vitest + fast-check for property-based tests. Pure logic lives in src/lib and has no React or network imports.
- Animation: GSAP or CSS only. Fog on a single <canvas>. Respect prefers-reduced-motion.
- Accessibility: every plot is a button with an aria-label stating branch, decay score and state.
