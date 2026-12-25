import { Link } from "react-router-dom";
import { stops } from "../data/stops";

/** Dots down the side of the journey, for jumping straight to a stop. */
const StopsNav = ({ current }: { current: number }) => (
  <nav className="stops-nav" aria-label="Stops">
    {stops.map((stop, index) => (
      <Link key={stop.id} to={`/#${stop.id}`} aria-current={index === current ? "true" : undefined}>
        <span>{stop.label}</span>
      </Link>
    ))}
  </nav>
);

export default StopsNav;
