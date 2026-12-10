---
"xp-forms": minor
---

Publish the types for writing a form integration as the npm package `@item-enonic-types/lib-forms`, released with the
app and with the same version.

An application that provides a form integration should import the types from it, instead of writing its own:
`Extensions` for the `extensions` function in _forms/forms.ts_, `FormExtensions` for each integration it returns (with
`satisfies FormExtensions`, so a misspelled member does not compile), `ReferenceSchema` for its `jsonSchema`, and
`FormEvent` for the data of the `custom.form.submit` event.

```bash
npm install --save-dev @item-enonic-types/lib-forms
```

The request passed to `extensions(req)` now has `locales`, as `Request` in `@enonic-types/core` declares it: the
languages the request accepts, or only the form's language when the form or its site has one.
