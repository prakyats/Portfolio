import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import Still from "../components/Still";
import { findProject, Project, projectAfter } from "../data/projects";
import { site } from "../data/site";
import { usePageMeta } from "../hooks/usePageMeta";
import NotFound from "./NotFound";

const ProjectStory = ({ project }: { project: Project }) => {
  usePageMeta(`${project.name}, by ${site.name}`, project.summary);
  const next = projectAfter(project.slug);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [project.slug]);

  return (
    <div className="story">
      <SiteNav />
      <main id="main">
        <div className="story-hero">
          <Still name={project.slug} priority />
          <div>
            <Link to={`/#${project.slug}`}>Back to the journey</Link>
            <h1>{project.name}</h1>
          </div>
        </div>

        <div className="page">
          <p className="summary">{project.summary}</p>

          {project.figuresTitle && <h2 className="figures-title">{project.figuresTitle}</h2>}
          {project.figures && (
            <dl className="figures">
              {project.figures.map(({ value, label }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {project.screenshot && <img className="screenshot" {...project.screenshot} loading="lazy" decoding="async" />}

          <div className="story-body">
            <div className="story-text">
              {project.story.map(({ title, text }) => (
                <section key={title}>
                  <h2>{title}</h2>
                  <p>{text}</p>
                </section>
              ))}
            </div>
            <aside aria-label="Project details">
              <h2>Role</h2>
              <p>{project.context}</p>
              <h2>Built with</h2>
              <p>{project.stack.join(", ")}</p>
              <h2>What’s in it</h2>
              <ul>
                {project.built.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div className="actions">
                {project.links.map(({ label, href }, index) => (
                  <a key={href} className={index === 0 ? "button button-solid" : undefined} href={href} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Link className="next" to={`/project/${next.slug}`}>
        <Still name={next.slug} />
        <span>
          Next <strong>{next.name}</strong>
        </span>
      </Link>
    </div>
  );
};

const ProjectPage = () => {
  const { slug } = useParams();
  const project = findProject(slug);
  return project ? <ProjectStory project={project} /> : <NotFound />;
};

export default ProjectPage;
