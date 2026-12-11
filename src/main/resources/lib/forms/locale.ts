import { Locale } from "/lib/time";
import { type Content, getSite, type Site } from "/lib/xp/portal";

const DEFAULT_LOCALE = Locale.ROOT.toLanguageTag();

export function getLocale({ content, site }: GetLocaleParams): string {
  return content?.language ?? site?.language ?? getSite()?.language ?? DEFAULT_LOCALE;
}

type GetLocaleParams = {
  content?: Pick<Content<unknown>, "language"> | null;
  site?: Pick<Site<XP.SiteConfig>, "language"> | null;
};
