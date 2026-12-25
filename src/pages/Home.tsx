import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Backdrop from "../components/Backdrop";
import CopyEmail from "../components/CopyEmail";
import SiteNav from "../components/SiteNav";
import StopsNav from "../components/StopsNav";
import { projects } from "../data/projects";
import { site } from "../data/site";
import { usePageMeta } from "../hooks/usePageMeta";
import { journeyProgress, Stop, stopOpacity } from "../scene/progress";

/** Projects whose monument stands on the left, leaving room for text on the right. */
const TEXT_ON_RIGHT = new Set(["group-memory-vault", "safar-saathi"]);

const credentials = [
  { figure: "2026", text: "Full-stack developer intern at Pixora Clips since May: MaxOff, the agency’s own site, and a client site for Yamuna Sky City" },
  { figure: "80+", text: "members led as President of Udbhava, the CSBS cell at DSCE" },
  { figure: "400+", text: "participants at Phoenix 3.0 and 100+ teams at Bruteforce Hackathon, both of which I organized" },
  { figure: "8.85", text: "CGPA in Computer Science and Business Systems at DSCE, Bangalore" },
];

const Home = () => {
  usePageMeta(`${site.name}, full-stack developer`);
  const main = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);

  const layout = useRef<Stop[]>([]);
  const getProgress = useCallback(() => journeyProgress(window.scrollY, layout.current), []);

  // Follow links such as /#contact, instantly when arriving from another page.
  // This comes before the first measurement, so the right stop is the first one painted.
  const { hash, key } = useLocation();
  const arrived = useRef(false);
  useLayoutEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) window.scrollTo({ top: target.offsetTop, behavior: arrived.current ? "auto" : "instant" });
    arrived.current = true;
  }, [hash, key]);

  // Fade each stop's text and shading with the scroll, outside React for speed.
  useLayoutEffect(() => {
    const update = () => {
      const all = layout.current;
      const strength = { left: 0, right: 0, top: 0 };
      all.forEach((stop, index) => {
        const section = main.current!.children[index] as HTMLElement;
        const opacity = stopOpacity(window.scrollY, window.innerHeight, stop, index === all.length - 1);
        const text = section.firstElementChild as HTMLElement;
        text.style.opacity = String(opacity);
        text.style.pointerEvents = opacity < 0.1 ? "none" : "";
        const shade = section.dataset.shade as keyof typeof strength;
        strength[shade] = Math.max(strength[shade], opacity);
      });
      for (const [shade, opacity] of Object.entries(strength))
        document.querySelector<HTMLElement>(`.shade-${shade}`)!.style.opacity = String(opacity);
      setCurrent(journeyProgress(window.scrollY, all, true));
    };
    // Measured only when the size changes, so scrolling never waits for layout.
    const measure = () => {
      layout.current = Array.from(main.current!.children as HTMLCollectionOf<HTMLElement>, (el) => ({ top: el.offsetTop, height: el.offsetHeight }));
      update();
    };
    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div className="journey">
      <Backdrop getProgress={getProgress} current={current} />
      <div className="shade shade-left" />
      <div className="shade shade-right" />
      <div className="shade shade-top" />
      <SiteNav />
      <StopsNav current={current} />

      <main ref={main} id="main">
        <section id="start" data-shade="left">
          <div className="stop">
            <h1>{site.name}</h1>
            <p className="intro">Full-stack developer in Bangalore. Scroll, and I’ll take you through what I’ve built.</p>
          </div>
        </section>

        {projects.map((project) => {
          const side = TEXT_ON_RIGHT.has(project.slug) ? "right" : "left";
          return (
            <section key={project.slug} id={project.slug} data-shade={side}>
              <div className={`stop stop-${side}`}>
                <div className="stop-text">
                  <h2>{project.name}</h2>
                  <p>{project.line}</p>
                  <div className="actions">
                    <Link className="button button-solid" to={`/project/${project.slug}`} aria-label={`Read the story of ${project.name}`}>
                      Read the story
                    </Link>
                    <a href={project.links[0].href} target="_blank" rel="noopener noreferrer">
                      {project.links[0].label}
                    </a>
                  </div>
                </div>
              </div>
            </section>
          );
        })}

        <section id="experience" data-shade="left">
          <div className="stop">
            <div className="stop-text">
              <h2>Beyond the code</h2>
              <dl className="credentials">
                {credentials.map(({ figure, text }) => (
                  <div key={figure}>
                    <dt>{figure}</dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="contact" data-shade="top">
          <div className="stop stop-top">
            <h2>Let’s build something</h2>
            <a className="email" href={`mailto:${site.email}`}>
              {site.email}
            </a>
            <div className="actions contact-links">
              <CopyEmail />
              <div className="actions socials">
                <a href={site.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
                <a href={site.github} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                <a href={site.instagram} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Home;
