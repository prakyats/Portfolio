import { FormEvent, useRef, useState } from "react";
import { site } from "../data/site";

type Status = "idle" | "sending" | "sent" | "failed";

/** Opens as a panel, so the closing shot stays clear. */
const ContactForm = ({ endpoint }: { endpoint: string }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`Form service answered ${response.status}`);
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <>
      <button type="button" className="button button-solid" onClick={() => dialog.current?.showModal()}>
        Write to me
      </button>
      <dialog ref={dialog} className="panel" aria-labelledby="contact-form-title">
        <button type="button" className="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <h2 id="contact-form-title">Write to me</h2>
        <form onSubmit={send}>
          <label htmlFor="contact-name">Your name</label>
          <input id="contact-name" name="name" autoComplete="name" required />
          <label htmlFor="contact-email">Your email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="message" rows={6} required />
          {/* Hidden from people; bots fill it in and the form service drops the message. */}
          <input className="trap" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <button type="submit" className="button button-solid" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send message"}
          </button>
          <p role="status">
            {status === "sent" && "Sent. I’ll reply to the email you gave."}
            {status === "failed" && `That didn’t go through. Please email me at ${site.email} instead.`}
          </p>
        </form>
      </dialog>
    </>
  );
};

export default ContactForm;
