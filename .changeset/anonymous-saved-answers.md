---
"xp-forms": patch
---

Fix anonymous visitors sharing saved answers. XP gives an anonymous visitor no session, so the answers of every
anonymous visitor to a form were saved under the same key, and one visitor could see and send the answers another had
given on earlier pages. The forms application now gives a visitor a session when it saves their answers, and a visitor
without one has no saved answers. Answers saved before the upgrade are not found afterwards; they expire within an hour.
