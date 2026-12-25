interface StillProps {
  /** A stop's id. */
  name: string;
  priority?: boolean;
}

/** A frame of the scene as an image, cropped for wide or tall screens. Decorative. */
const Still = ({ name, priority = false }: StillProps) => (
  <picture>
    <source media="(max-aspect-ratio: 85/100)" srcSet={`/stills/${name}-tall.webp`} />
    <img src={`/stills/${name}-wide.webp`} alt="" decoding={priority ? "sync" : "async"} loading={priority ? "eager" : "lazy"} />
  </picture>
);

export default Still;
