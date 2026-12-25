import { Link } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import Still from "../components/Still";
import { site } from "../data/site";
import { usePageMeta } from "../hooks/usePageMeta";

const NotFound = () => {
  usePageMeta(`Page not found, ${site.name}`);
  return (
    <div className="story">
      <SiteNav />
      <main id="main" className="story-hero story-hero-full">
        <Still name="experience" priority />
        <div>
          <h1>Nothing out here</h1>
          <p>This page doesn’t exist, or it has moved.</p>
          <Link className="button button-solid" to="/">
            Back to the start
          </Link>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
