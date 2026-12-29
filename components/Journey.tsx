import type { Milestone } from '@/lib/content';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The journey's heading and milestone cards. Inside the services stage the road scene positions them
 * beside their painted marks; without WebGL (or with reduced motion) they are a plain grid.
 */
export default function JourneyContent({ items }: { items: Milestone[] }) {
  return (
    <>
      <div className="jr-head">
        <h2><span>The road</span> so far.</h2>
        <p>From a green olympiad to an INSPIRE award. It keeps going.</p>
        <p className="jr-count" aria-hidden="true"><b>01</b> / {pad(items.length)}</p>
      </div>
      <ol className="jr-list">
        {items.map((m) => (
          <li key={m.mark + m.title}>
            <time>{m.when}</time>
            <h3>{m.title}</h3>
            <p>{m.text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
