declare global {
  interface Window {
    Turbo?: unknown;
  }
}

/**
 * Submits the form inside it when one of its inputs changes, and hides the submit button.
 *
 * Only on sites with Turbo, which updates just the frame below the question. Without Turbo each change would load the
 * whole page, so a keyboard user moving through radio buttons with the arrow keys would lose focus on every step.
 * The submit button is then kept.
 */
export default class FormSubmitOnChange extends HTMLElement {
  private formEl: HTMLFormElement | null = null;
  private submitButtonEl: HTMLButtonElement | null = null;
  private inputEls: NodeListOf<Element> | null = null;
  private isSetUp = false;

  private debouncedRequestSubmit = debounce((e: Event) => this.requestSubmit(e), 50);

  private setUpWhenReady = (): void => {
    // The script is async, so the element can be connected before the parser has added its children
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", this.setUpWhenReady, { once: true });
    }
    // Turbo can be loaded after this script. It sends "turbo:load" once it has started.
    else if (!window.Turbo) {
      document.addEventListener("turbo:load", this.setUpWhenReady, { once: true });
    } else if (this.isConnected) {
      this.setUp();
    }
  };

  connectedCallback(): void {
    this.setUpWhenReady();
  }

  disconnectedCallback(): void {
    document.removeEventListener("DOMContentLoaded", this.setUpWhenReady);
    document.removeEventListener("turbo:load", this.setUpWhenReady);

    if (!this.isSetUp) {
      return;
    }

    this.isSetUp = false;
    this.submitButtonEl?.removeAttribute("hidden");
    this.formEl?.removeEventListener("reset", this.debouncedRequestSubmit);
    this.inputEls?.forEach((el) => {
      el.removeEventListener("change", this.debouncedRequestSubmit);
    });
  }

  private setUp(): void {
    if (this.isSetUp) {
      return;
    }

    this.formEl = this.querySelector("form");
    this.submitButtonEl = this.formEl?.querySelector<HTMLButtonElement>("button[type=submit]") ?? null;
    this.inputEls = this.formEl
      ? this.formEl.querySelectorAll("input, select, textarea")
      : this.querySelectorAll("input[form], select[form], textarea[form]");

    if (!this.formEl && (!this.inputEls || this.inputEls.length === 0)) {
      console.error("SubmitFormOnChange: No form or input elements found");
      return;
    }

    this.isSetUp = true;
    this.submitButtonEl?.setAttribute("hidden", "");
    this.formEl?.addEventListener("reset", this.debouncedRequestSubmit);
    this.inputEls?.forEach((inputEl) => {
      inputEl.addEventListener("change", this.debouncedRequestSubmit);
    });
  }

  requestSubmit(e: Event): void {
    const target = e.target;

    // The target of a "reset" event is the form itself
    if (target instanceof HTMLFormElement) {
      target.requestSubmit();
    } else if (target && this.isHTMLInputElement(target)) {
      target.form?.requestSubmit();
    }
  }

  isHTMLInputElement(el: unknown): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
    const inputEl = el as HTMLElement;
    return inputEl?.nodeName === "INPUT" || inputEl?.nodeName === "SELECT" || inputEl?.nodeName === "TEXTAREA";
  }
}

function debounce<T extends unknown[]>(func: (...args: T) => void, wait: number): (...args: T) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return (...args: T) => {
    if (timeout !== null) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

if (window.customElements.get("submit-form-on-change") === undefined) {
  window.customElements.define("submit-form-on-change", FormSubmitOnChange);
}
