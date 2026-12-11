import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { getMap } from "/lib/xp/grid";

const store = getMap<Record<string, string>>("no.item.forms");

const sessionBean = __.newBean<{
  getSessionId(create: boolean): string | null;
}>("no.item.forms.SessionBean");

/** The answers saved for this visitor and form. A visitor without a session has none. */
export function loadFromStore(contentId: string): SubmittedValues {
  const key = toStoreKey(sessionBean.getSessionId(false), contentId);

  return key ? (JSON.parse(store.get(key) ?? "{}") as SubmittedValues) : {};
}

/** Saves the answers for this visitor and form, giving an anonymous visitor a session first */
export function saveToStore(contentId: string, values: SubmittedValues): void {
  const key = toStoreKey(sessionBean.getSessionId(true), contentId);

  if (key) {
    store.set({
      key,
      value: JSON.stringify(values),
      ttlSeconds: 3600,
    });
  }
}

export function deleteFromStore(contentId: string): void {
  const key = toStoreKey(sessionBean.getSessionId(false), contentId);

  if (key) {
    store.delete(key);
  }
}

/**
 * The key of a visitor's saved answers for a form. Without a session there is no key, so visitors without one never
 * share saved answers.
 */
export function toStoreKey(sessionId: string | null | undefined, contentId: string): string | undefined {
  return sessionId ? `${sessionId}-${contentId}` : undefined;
}
