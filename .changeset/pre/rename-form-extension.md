---
"xp-forms": minor
---

**Breaking:** the type of one form type in `@item-enonic-types/lib-forms` is renamed from `FormExtensions` to
`FormExtension`, since it describes a single integration. `Extensions` now returns `FormExtension | FormExtension[]`.
Replace `satisfies FormExtensions` with `satisfies FormExtension` in your form types.
