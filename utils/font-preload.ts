// utils/font-preload.ts
// Preload strictly the two above-the-fold fonts (Hero headline BlackD4 + Header navigation Medium)
// to eliminate above-the-fold font waterfall and desktop nav layout shift (0.000 CLS)
export const fontPreloadLinks = [
  {
    rel: 'preload' as const,
    href: '/fonts/d4/IRANSansX-BlackD4.woff2',
    as: 'font' as const,
    type: 'font/woff2' as const,
    crossorigin: 'anonymous' as const
  },
  {
    rel: 'preload' as const,
    href: '/fonts/woff2/IRANSansX-Medium.woff2',
    as: 'font' as const,
    type: 'font/woff2' as const,
    crossorigin: 'anonymous' as const
  }
];
