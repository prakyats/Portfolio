import { Link } from "react-router-dom";
import { projects } from "../data/projects";
import { site } from "../data/site";

const SiteNav = () => (
  <header className="site-nav">
    <a className="skip" href="#main">
      Skip to content
    </a>
    <nav aria-label="Main">
      <Link className="site-name" to="/#start">
        {site.name}
      </Link>
      <Link className="wide-only" to={`/#${projects[0].slug}`}>
        Work
      </Link>
      <Link className="wide-only" to="/#experience">
        Experience
      </Link>
      <a href={site.resume} target="_blank" rel="noopener noreferrer">
        Resume
      </a>
      <Link to="/#contact">Contact</Link>
    </nav>
  </header>
);

export default SiteNav;
