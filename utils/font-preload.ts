// utils/font-preload.ts
// Preload strictly the single critical hero headline font weight to prevent above-the-fold CLS
// Additional weights load asynchronously on-demand with font-display: swap to prevent mobile network choking
export const fontPreloadLinks = [
  {
    rel: 'preload' as const,
    href: '/fonts/d4/IRANSansX-BlackD4.woff2',
    as: 'font' as const,
    type: 'font/woff2' as const,
    crossorigin: 'anonymous' as const
  }
];
