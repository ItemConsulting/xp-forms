import type { Extensions } from "@item-enonic-types/lib-forms";
import { getEmailFormExtension } from "/forms/email";
import { forceArray } from "/lib/forms/arrays";
import { notNullOrUndefined } from "/lib/forms/utils";
import { getSiteConfig } from "/lib/xp/portal";

/** A form type chosen in the site config */
type FormType = NonNullable<XP.SiteConfig["formTypes"]>;

/** The form types chosen in the site config. Each is written as an integration, in its own folder under /forms. */
export const extensions: Extensions = (req) =>
  forceArray<FormType>(getSiteConfig<XP.SiteConfig>()?.formTypes)
    .map((formType) => {
      switch (formType._selected) {
        case "email":
          return getEmailFormExtension(req);

        default:
          return undefined;
      }
    })
    .filter(notNullOrUndefined);
