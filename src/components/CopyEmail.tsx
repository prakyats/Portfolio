import { useState } from "react";
import { site } from "../data/site";

const CopyEmail = () => {
  const [label, setLabel] = useState("Copy email");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setLabel("Copied");
    } catch {
      setLabel("Couldn’t copy");
    }
    setTimeout(() => setLabel("Copy email"), 2500);
  };

  return (
    <button type="button" className="button" onClick={copy}>
      <span aria-live="polite">{label}</span>
    </button>
  );
};

export default CopyEmail;
