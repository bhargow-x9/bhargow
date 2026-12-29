'use client';

export default function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
  };
  return (
    <button className="theme" type="button" aria-label="Switch theme" onClick={toggle}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <g className="lid-open"><path d="M5 24Q24 6 43 24Q24 42 5 24Z" /><circle cx="24" cy="24" r="7" /></g>
        <path className="lid-shut" d="M5 21Q24 39 43 21M12 28l-4 6M24 31v7M36 28l4 6" />
      </svg>
    </button>
  );
}
