'use client';

import { useEffect } from 'react';

const PARTS = '.about > *, .toolbox h2, .toolbox dl > div, .more h2, .more li, .testimonials > *, .contact > *';

/** Lifts each part of a section in as it scrolls into view. Added by script, so nothing stays hidden without it. */
export default function Rise() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll<HTMLElement>(PARTS).forEach((n) => {
      n.style.setProperty('--d', `${([...n.parentElement!.children].indexOf(n) % 4) * 0.08}s`);
      n.classList.add('rise');
      io.observe(n);
    });
    return () => io.disconnect();
  }, []);
  return null;
}
