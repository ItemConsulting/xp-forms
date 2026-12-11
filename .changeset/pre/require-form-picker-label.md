---
"xp-forms": minor
---

Require a label for each form picker, the question shown above its options, and drop the "Choose form" default. A form picker saved without a label shows its radio buttons without a legend until an editor gives it one. **Breaking:** a form picker's `data.label` in Guillotine is now a nullable `String` with the label as the editor wrote it (`null` for a form picker saved without one), instead of a `String!` with "Choose form" filled in
