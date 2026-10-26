export default class FormSubmitOnChange extends HTMLElement {
  private formEl: HTMLFormElement | null = null;
  private submitButtonEl: HTMLButtonElement | null = null;
  private inputEls: NodeListOf<Element> | null = null;

  private debouncedRequestSubmit = debounce((e: Event) => this.requestSubmit(e), 50);

  connectedCallback(): void {
    this.formEl = this.querySelector("form");
    this.submitButtonEl = this.formEl?.querySelector<HTMLButtonElement>("button[type=submit]") ?? null;
    this.inputEls = this.formEl
      ? this.formEl.querySelectorAll("input, select, textarea")
      : this.querySelectorAll("input[form], select[form], textarea[form]");

    if (!this.formEl && (!this.inputEls || this.inputEls.length === 0)) {
      console.error("SubmitFormOnChange: No form or input elements found");
      return;
    }

    this.submitButtonEl?.setAttribute("hidden", "");
    this.formEl?.addEventListener("reset", this.debouncedRequestSubmit);
    this.inputEls?.forEach((inputEl) => {
      inputEl.addEventListener("change", this.debouncedRequestSubmit);
    });
  }

  disconnectedCallback(): void {
    this.submitButtonEl?.removeAttribute("hidden");
    this.formEl?.removeEventListener("reset", this.debouncedRequestSubmit);
    this.inputEls?.forEach((el) => {
      el.removeEventListener("change", this.debouncedRequestSubmit);
    });
  }

  requestSubmit(e: Event): void {
    const inputEl = e.target;

    if (inputEl && this.isHTMLInputElement(inputEl)) {
      inputEl.form?.requestSubmit();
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
