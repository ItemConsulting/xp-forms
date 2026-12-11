/*
 * Sends a form marked with data-submit-once once: later presses of its submit button are ignored while the first
 * submission is on its way. The button stays enabled, since a disabled button gives no feedback and cannot be reached
 * by keyboard. The server recognises a repeat of the same submission anyway; this keeps the requests down.
 *
 * - Listens in the bubbling phase, after the Turnstile script's capture listener, and lets a submit that something
 *   else has cancelled pass: the Turnstile script cancels a submit made before its token is ready, and sends the form
 *   itself once the token arrives. That later submit is the first real one.
 * - A page the browser restores from its back-forward cache after a form on it was submitted is loaded again with a
 *   GET (never location.reload(), which would post again a page that was itself the answer to a post), so the server
 *   renders it as it stands now: after a success an empty form with a new submission id.
 * - Turbo's turbo:submit-end clears the mark, so a Turbo submit that fails on the network leaves the form usable.
 */

export {};

const ATTRIBUTE_SUBMIT_ONCE = "data-submit-once";

const busyForms = new Set<HTMLFormElement>();

let hasSubmitted = false;

document.addEventListener("submit", (event) => {
  const form = event.target;

  if (!(form instanceof HTMLFormElement) || !form.hasAttribute(ATTRIBUTE_SUBMIT_ONCE)) {
    return;
  }

  if (busyForms.has(form)) {
    event.preventDefault();
    return;
  }

  if (event.defaultPrevented) {
    return;
  }

  busyForms.add(form);
  hasSubmitted = true;
});

document.addEventListener("turbo:submit-end", (event) => {
  if (event.target instanceof HTMLFormElement) {
    busyForms.delete(event.target);
  }
});

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) {
    return;
  }

  if (hasSubmitted) {
    location.replace(location.href);
  } else {
    busyForms.clear();
  }
});
