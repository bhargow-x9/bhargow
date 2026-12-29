import type { Testimonial } from '@/lib/content';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

function Card({ t }: { t: Testimonial }) {
  const initials = t.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const rating = Math.max(0, Math.min(5, Math.round(t.rating ?? 0)));
  const when = new Date(t.date);
  return (
    <figure className="rv-card">
      <figcaption className="rv-who">
        {t.photo
          ? <img className="rv-face" src={t.photo} alt="" width={44} height={44} loading="lazy" decoding="async" />
          : <span className="rv-face" aria-hidden="true">{initials}</span>}
        <span>
          <b>{t.name}</b>
          <small>{t.role}</small>
        </span>
      </figcaption>
      {rating > 0 && (
        <p className="rv-stars" aria-label={`${rating} out of 5`}>
          {Array.from({ length: 5 }, (_, i) => <i key={i} className={i < rating ? 'on' : undefined} aria-hidden="true" />)}
        </p>
      )}
      <blockquote>“{t.quote}”</blockquote>
      {!Number.isNaN(when.getTime()) && <time dateTime={t.date}>{day.format(when)}</time>}
    </figure>
  );
}

/** One row that drifts sideways forever: the cards twice over, the copy hidden from screen readers. */
function Row({ items, reverse }: { items: Testimonial[]; reverse?: boolean }) {
  // a short row is repeated so it always runs wider than the screen
  const run = Array.from({ length: Math.max(1, Math.ceil(6 / items.length)) }, () => items).flat();
  return (
    <div className={reverse ? 'rv-row rev' : 'rv-row'} style={{ ['--n' as string]: run.length }}>
      <ul className="rv-track">
        {run.map((t, i) => <li key={i} aria-hidden={i >= items.length || undefined}><Card t={t} /></li>)}
        {run.map((t, i) => <li key={`b${i}`} aria-hidden="true"><Card t={t} /></li>)}
      </ul>
    </div>
  );
}

export default function Testimonials({ items }: { items: Testimonial[] }) {
  const rows = items.length > 3 ? [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)] : [items];
  return (
    <>
      <div className="rv-head">
        <h2>What reviewers <span>said</span> about AeroTower</h2>
        <p>
          {items.length > 0
            ? 'Feedback quoted on the project site, shown by role only.'
            : 'Real words from the people I build for will live here. None are made up.'}
        </p>
      </div>
      {items.length > 0 ? (
        <div className="rv-rows">{rows.map((r, i) => <Row key={i} items={r} reverse={i === 1} />)}</div>
      ) : (
        <div className="rv-empty">
          <p>No client quotes here yet, and I would rather leave this space empty than fill it with made-up ones.</p>
          <p>Worked with me on something? <a href="#contact">Tell me how it went</a> and, with your permission, your words go here.</p>
        </div>
      )}
    </>
  );
}
