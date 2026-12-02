---
"xp-forms": minor
---

Give the form picker in Guillotine what a headless frontend needs to follow the visitor's choices itself: every form picker and form that can be reached through its options (`reachableFormPickers` and `reachableForms`), the unique value each option is sent as (`name`), its label with "Choose form" filled in when the editor gave none, and the text of the button that applies a choice (`submitButtonText`). The texts are in the form picker's language
