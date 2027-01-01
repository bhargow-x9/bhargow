import type { ReactNode } from 'react';
import AboutPhoto from '@/components/AboutPhoto';
import BackToTop from '@/components/BackToTop';
import ContactForm from '@/components/ContactForm';
import Stack from '@/components/Stack';
import Rise from '@/components/Rise';
import Services from '@/components/Services';
import SkillsKeyboard from '@/components/SkillsKeyboard';
import Stage from '@/components/Stage';
import Testimonials from '@/components/Testimonials';
import ThemeToggle from '@/components/ThemeToggle';
import {
  CERTIFICATIONS, EDUCATION, JOURNEY, SMALL_PROJECTS, GITHUB_BADGES, GITHUB_REPOS, NAV, PROFILE, PROJECTS, SOCIALS, TESTIMONIALS, type Milestone,
} from '@/lib/content';

function Out({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return <a href={href} className={className} target="_blank" rel="noopener">{children}</a>;
}

const SPECIALITIES = ['AI and machine learning', 'Robotics and electronics', 'Sustainable tech', 'Graphic design', 'Project management', 'Team leadership', 'Public speaking'];
// self-rated
const SKILLS = [['Critical thinking', 95], ['Problem solving', 92], ['Project development', 90], ['Hands-on experiments', 88], ['Creative design', 85], ['Team collaboration', 85]] as const;

// education and certifications join the road before its last stop ("Now"), once they are filled in
const milestones: Milestone[] = [
  ...JOURNEY.slice(0, -1),
  ...EDUCATION.map((e) => ({ mark: e.years.toUpperCase(), when: e.years, title: e.title, text: e.place })),
  ...CERTIFICATIONS.map((c) => ({ mark: c.year, when: c.year, title: c.title, text: `Certificate from ${c.by}.` })),
  ...JOURNEY.slice(-1),
];

export default function Home() {
  const year = new Date().getFullYear();
  return (
    <>
      <a className="skip" href="#work">Skip to work</a>
      <ThemeToggle />
      <Rise />
      <main>
        <Stage />

        <section className="work" id="work">
          <Stack />
        </section>

        <section className="about" id="about">
          <div className="about-text">
            <h2 className="band">About me</h2>
            <div className="hello">
              <p>Hi! I’m <em>{PROFILE.name}</em>, a <em>Class IX student</em> and school prefect at Chinmaya Vidyalaya, Bokaro Steel City. My journey began with simple experiments and has grown into projects that aim to solve real-world problems.</p>
              <p>I like building things with AI, robotics and sustainable tech, from an aeroponics tower and an algae bioreactor to a robot car and <em>BoardPrep</em>, which my team and I shipped to my school. I am an <em>INSPIRE awardee</em> and an NCSC state-level winner, and I enjoy graphic design, leading a team, managing projects and speaking in public. Outside of projects, I’m a <em>foodie</em> who loves travelling, and I like making the most of every opportunity.</p>
              <p>I design <em>websites</em>, <em>graphics</em> and <em>magazines</em>, and I <em>host events</em>.</p>
              <p><em>Inspired by</em> Dr. A. P. J. Abdul Kalam: “Dream, Dream, Dream. Dreams transform into thoughts and thoughts result in action.”</p>
            </div>
            <h3>Contact</h3>
            <ul className="about-contact">
              {PROFILE.email && <li><a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a></li>}
              {SOCIALS.map((s) => <li key={s.label}><Out href={s.href}>{s.href.replace(/^https?:\/\/(www\.)?/, '')}</Out></li>)}
              <li className="avail"><i aria-hidden="true" />{PROFILE.availability}</li>
            </ul>
          </div>
          <AboutPhoto />
          <div className="about-panel">
            <div>
              <h3>Journey <span className="pill">2023 – now</span></h3>
              <p>From green olympiads to an INSPIRE award, with {PROJECTS.length} projects built or being built along the way.</p>
            </div>
            <div>
              <h3>What I focus on</h3>
              <ul className="split">{SPECIALITIES.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <div>
              <h3>Skills, self-rated</h3>
              <ul className="split">{SKILLS.map(([t, n]) => <li key={t}>{t} {n}%</li>)}</ul>
            </div>
            <div>
              <h3>GitHub achievements</h3>
              <ul className="split">{GITHUB_BADGES.map((b) => <li key={b}>{b}</li>)}</ul>
            </div>
            <div>
              <h3>Repositories</h3>
              <ul className="split">{GITHUB_REPOS.map((r) => <li key={r}><Out href={`https://github.com/bhargow-x9/${r}`}>{r}</Out></li>)}</ul>
            </div>
            <div>
              <h3>Fun fact</h3>
              <p>“Life Roaster. Always experimenting and creating new ideas. Because why not make life a little more interesting?”</p>
            </div>
            <div>
              <h3>In numbers</h3>
              <ul className="inline nums-row"><li><b>{PROJECTS.length}</b> projects</li><li><b>8</b> awards and certificates</li></ul>
            </div>
          </div>
        </section>

        <section className="toolbox" id="skills">
          <h2>Skills and technologies</h2>
          <SkillsKeyboard />
        </section>

        <section className="services" id="services">
          <Services journey={milestones} small={SMALL_PROJECTS} />
        </section>

        <section className="testimonials" id="testimonials">
          <Testimonials items={TESTIMONIALS} />
        </section>

        <section className="contact" id="contact">
          <h2>Want to build or learn together?</h2>
          <div className="reach">
            <p className="avail"><i aria-hidden="true" />{PROFILE.availability}</p>
            {PROFILE.email && <p><a className="mail" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a></p>}
            <ul className="socials">{SOCIALS.map((s) => <li key={s.label}><Out href={s.href}>{s.label}</Out></li>)}</ul>
          </div>
          {PROFILE.email
            ? <ContactForm to={PROFILE.email} />
            : <div className="form-off"><p>You can find me on Instagram.</p><Out href="https://instagram.com/reskull.io9" className="btn">Find me on Instagram</Out></div>}
        </section>
      </main>

      <footer className="foot">
        <p className="big" aria-hidden="true"><span>Bhargow</span> <b>Kumar</b></p>
        <div className="foot-row">
          <p>© {year} {PROFILE.name}</p>
          <nav aria-label="Quick links"><ul>{NAV.map((n) => <li key={n.href}><a href={n.href}>{n.label}</a></li>)}</ul></nav>
          <ul className="socials">{SOCIALS.map((s) => <li key={s.label}><Out href={s.href}>{s.label}</Out></li>)}</ul>
          <BackToTop />
        </div>
        <details className="credit">
          <summary>Credits</summary>
          Truck model: <Out href="https://sketchfab.com/3d-models/scania-truck-59889032d0ad457c81d7e058c79eedf8">“Scania truck”</Out> by{' '}
          <Out href="https://sketchfab.com/PusztaiAndras">PAndras</Out>. Container model: <Out href="https://sketchfab.com/3d-models/shipping-container-5c26a86ff20c4df689b5fbd760337845">“Shipping container”</Out> by{' '}
          <Out href="https://sketchfab.com/Evanz">Evan</Out>. Cartons: <Out href="https://sketchfab.com/3d-models/boxes-7ca939ca9d624752a812ca81cd08df79">“Boxes”</Out> by{' '}
          <Out href="https://sketchfab.com/hroloumi">Hamidreza Oloumi</Out>. All <Out href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Out>,
          simplified, compressed and recoloured for this site; the container's markings were removed and its doors and inside added.
        </details>
      </footer>
    </>
  );
}
