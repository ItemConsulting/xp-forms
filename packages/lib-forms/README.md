# @item-enonic-types/lib-forms

TypeScript types for writing a form integration for the [Enonic XP forms application](https://github.com/ItemConsulting/xp-forms)
(`no.item.forms`): the `extensions` function an application exports from _forms/forms.ts_, the integration
definitions it returns, the reference schema, and the submission event the application listens for.

The package contains only types. Import them with `import type`, so nothing is left of them in the compiled
application.

## Install

```bash
npm install --save-dev @item-enonic-types/lib-forms
```

`@enonic-types/core` is a peer dependency, for the type of the request `extensions` gets. Use the version of the
package that matches the version of the forms application you run: they are released together, with the same version.

Until the first stable release, every version is a beta, published under the `beta` tag. npm also points `latest` at
the first version published, so `npm install` without a tag gives that first beta until a stable release moves
`latest`: install `@item-enonic-types/lib-forms@beta`, or the exact version of your forms application.

## Registering a form type

In _forms/forms.ts_, type `extensions` with `Extensions`, and annotate each definition it returns with
`satisfies FormExtensions`. TypeScript does not check the object a function returns for members it does not know, so
without `satisfies` a misspelled member such as `value` would compile and be ignored.

```typescript
import type { Extensions, FormExtensions, ReferenceSchema } from "@item-enonic-types/lib-forms";

const CONTACT_SCHEMA: ReferenceSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Contact",
  type: "object",
  properties: {
    name: { type: "string", description: "Name", minLength: 3 },
    email: { type: "string", description: "Email" },
  },
  required: ["name", "email"],
};

export const extensions: Extensions = () =>
  ({
    id: "contact",
    displayName: "Contact form",
    description: "Sends the answers to our CRM",
    jsonSchema: CONTACT_SCHEMA,
    values: () => ({ email: "this.is@my.email" }),
  }) satisfies FormExtensions;
```

When a form using the integration is saved, the forms application checks that it has a field for each property, that
the fields in `required` are required, and that each field has a validation rule of every kind its property names
(`minLength`, `maxLength`, `minItems`, `maxItems` or `pattern`). It checks only the kind of rule, not its value, and
it doesn't compare a property's `type` with the field's type. A keyword it would ignore entirely, such as `format` or
`enum`, does not compile.

## Listening for form submissions

Type the event data with `FormEvent`, and name the fields your integration expects with its type parameter:

```typescript
import type { FormEvent } from "@item-enonic-types/lib-forms";
import { listener } from "/lib/xp/event";

type ContactValues = {
  name: string;
  email: string;
};

listener<FormEvent<ContactValues>>({
  type: "custom.form.submit",
  localOnly: true,
  callback: (event) => {
    // Act only on forms sent to this application's own integration
    if (event.data.integration?.id !== `${app.name}:contact`) {
      return;
    }

    log.info(`${event.data.values.name} <${event.data.values.email}> submitted the form ${event.data.formId}`);
  },
});
```

See the forms application's [README](https://github.com/ItemConsulting/xp-forms#readme) for how integrations work.
