'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';

/** Keep wheel smoothing on the landing page. Editors and forms use native scrolling. */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== '/') return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scroller: Lenis | undefined;
    const update = () => {
      scroller?.destroy();
      scroller = preference.matches
        ? undefined
        : new Lenis({ autoRaf: true, anchors: { offset: -76 }, allowNestedScroll: true });
    };
    update();
    preference.addEventListener('change', update);
    return () => {
      preference.removeEventListener('change', update);
      scroller?.destroy();
    };
  }, [pathname]);

  return null;
}
