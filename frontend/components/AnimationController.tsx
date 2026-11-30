'use client';

import { useEffect } from 'react';

export default function AnimationController() {
  useEffect(() => {
    const navbar = document.querySelector('nav.site-navbar');
    if (!navbar) return;

    let frame = 0;
    function update() {
      navbar?.classList.toggle('navbar-scrolled', window.scrollY > 40);
      frame = 0;
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
