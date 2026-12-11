import type { Request } from "@enonic-types/core";
import type { ContentForm } from "/lib/forms/contents";
import { get as getOne, getSite as getSiteOfContent, type Site } from "/lib/xp/content";
import { getSite } from "/lib/xp/portal";

/*
  The form an API of this application is called for. A frontend that renders the form itself calls the API on the
  form's site, with the form's id as the last segment of the path, as in ".../_/no.item.forms:submit/<id>", so that no
  field name can clash with it.
*/

/** The name of the API a frontend posts a filled-in form to. Sites mount it in cms/site.yaml. */
export const SUBMIT_API = "submit";

/** The name of the API a frontend posts a form's answers to, to get the listing of its review page */
export const REVIEW_API = "review";

/** A form on the site its API is called on */
export type FormOfSite = {
  content: ContentForm;
  site: Site<XP.SiteConfig>;
};

/**
 * The form whose id is in the path, when it is a form on the site the API is called on, or undefined. The site's config
 * applies to the form (the spam prevention of the submit API, for one), and the form is read from the site's project
 * and branch, so a form on another site is not found.
 */
export function getFormOfSite(req: Request, apiName: string): FormOfSite | undefined {
  const formId = getFormIdFromPath(req.path, apiName);
  const content = formId ? getOne<ContentForm>({ key: formId }) : null;
  const site = getSite<XP.SiteConfig>();

  return content?.type === "no.item.forms:form" && site && getSiteOfContent({ key: content._id })?._id === site._id
    ? { content, site }
    : undefined;
}

/** The segment of the path after the API's name, or undefined when there is none */
export function getFormIdFromPath(path: string, apiName: string): string | undefined {
  const marker = `/${toApiKey(apiName)}/`;
  const index = path.indexOf(marker);
  const formId = index === -1 ? "" : path.substring(index + marker.length).split("/")[0];

  return formId ? decodeURIComponent(formId) : undefined;
}

/** The key of one of this application's APIs, as in "no.item.forms:submit" */
export function toApiKey(apiName: string): string {
  return `${app.name}:${apiName}`;
}
