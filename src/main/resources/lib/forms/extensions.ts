import type { Integration, ReferenceSchema } from "@item-enonic-types/lib-forms";
import type { AssertAssignable } from "/lib/forms/types";

/**
 * An integration as `IntegrationsMapper` gives it: the public `Integration`, and the key of the application that provides
 * it. It is sent as it is in the submission event, where only the members of `Integration` are promised. Written out as
 * its own type, since an intersection with `Integration` would turn a conflicting member into `never` and still fit.
 */
export type AppIntegration = {
  id: string;
  displayName: string;
  description?: string;
  application: string;
};

export type AppIntegrationFitsIntegration = AssertAssignable<AppIntegration, Integration>;

export type FormType = {
  integration: AppIntegration;
  jsonSchema?: ReferenceSchema;
};

type FormTypeRaw = {
  integration: AppIntegration;
  jsonSchema?: ReferenceSchema | Record<string, never>;
};

/*
  The form types are run with the site of the form passed in, since they read the site's config from
  the request, and Guillotine is served outside any site. Without a form, they get the request's site.
  The bean is given null rather than undefined, which the script engine would pass as "undefined".
*/

const extensionsBean = __.newBean<{
  getIntegrations(formId: string | null): AppIntegration[];
  getPrepopulationValues(id: string, formId: string | null): Record<string, unknown> | undefined;
  getFormType(id: string, formId: string | null): FormTypeRaw | null;
}>("no.item.forms.ExtensionsBean");

export function getIntegrations(formId?: string): AppIntegration[] {
  return __.toNativeObject(extensionsBean.getIntegrations(formId ?? null));
}

export function getPrepopulationValues(id: string | undefined, formId: string): Record<string, unknown> {
  return id ? (__.toNativeObject(extensionsBean.getPrepopulationValues(id, formId)) ?? {}) : {};
}

/** The form type a form is sent to, and the schema it expects of the form. Undefined without one. */
export function getFormType(id: string | undefined, formId: string): FormType | undefined {
  const formType = id ? __.toNativeObject(extensionsBean.getFormType(id, formId)) : null;

  return formType
    ? {
        integration: formType.integration,
        // A form type that expects nothing gives an empty schema
        jsonSchema:
          formType.jsonSchema && Object.keys(formType.jsonSchema).length > 0
            ? (formType.jsonSchema as ReferenceSchema)
            : undefined,
      }
    : undefined;
}
