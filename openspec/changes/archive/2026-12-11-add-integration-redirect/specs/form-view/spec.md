# Spec Delta

## ADDED Requirements

### Requirement: Destination after submission

After a successful submission the part SHALL redirect (HTTP 303) to the URL in the `redirect` of the integration's `post` response, when there is one. Otherwise it SHALL redirect to the success page. A redirect to the integration's URL SHALL work as a full browser navigation, including to another domain and on sites that use Turbo.

#### Scenario: Integration gives a URL

- **WHEN** a valid form is submitted and its integration's `post` succeeds with a `redirect`
- **THEN** the saved answers are deleted, the submission event is emitted and the user is redirected to that URL

#### Scenario: Form without integration

- **WHEN** a valid form without an integration is submitted
- **THEN** the user is redirected to the success page

#### Scenario: Integration without redirect

- **WHEN** a valid form is submitted and its integration has no `post`, or `post` succeeds without a `redirect`
- **THEN** the user is redirected to the success page

#### Scenario: Redirect to another domain on a site that uses Turbo

- **WHEN** the site loads Turbo and the integration's `post` returns a `redirect` on another domain
- **THEN** the browser navigates to that URL

#### Scenario: Failure on a site that uses Turbo

- **WHEN** the site loads Turbo and the integration's `post` fails
- **THEN** the submitting page is shown again with the error summary

#### Scenario: Other pages keep Turbo

- **WHEN** the site loads Turbo and the user moves from page 1 to page 2 of a form whose integration has `post`
- **THEN** page 2 is loaded by Turbo as before; only the submitting page's form makes a full browser navigation

#### Scenario: External flow returns to the success page

- **WHEN** the user was redirected to another site and later requests the form's success page by its page number
- **THEN** the success page is shown

### Requirement: Submission id

Each filled-in form SHALL have a submission id, a UUID that stays the same on every page of the form and when the same filled-in form is submitted more than once, and is new when the user starts the form again after a successful submission. The submission id SHALL NOT be part of the answers: it is not validated, not listed on the review page or the read-only preview, and not included in the submitted values.

#### Scenario: Same id on every page

- **WHEN** the user goes from page 1 to page 3 of a form and submits the review page
- **THEN** the submission carries the id the form got when page 1 was first shown

#### Scenario: Two tabs in one session

- **WHEN** the user reaches page 2 of a three-page form in one tab, opens the form in a second tab (which shows the saved answers' id) and goes on to its last page, then submits the form successfully in the first tab, and then submits the last page in the second tab
- **THEN** the second submission is an answered repeat: the first's outcome is replayed and `post` is not called again

#### Scenario: Double click on submit

- **WHEN** the user's browser posts the submitting page twice in a row
- **THEN** both submissions carry the same submission id

#### Scenario: Back to an earlier page after success

- **WHEN** after a successful submission, the browser restores its stored copy of page 1 of a three-page form, and the user posts it
- **THEN** the form gets a new submission id, and submitting it later calls `post` with that id

#### Scenario: Back button restores the page without scripts

- **WHEN** scripts do not run, the user submits the form, goes back with the browser's back button, the browser shows its stored copy of the submitting page, and the user submits it again
- **THEN** the second submission carries the same submission id as the first

#### Scenario: Back button loads the page again

- **WHEN** the user submits a one-page form, goes back with the browser's back button, and the page is loaded again
- **THEN** the page has empty fields and a new submission id

#### Scenario: New visit after a successful submission

- **WHEN** the user submits the form and later opens the form again from its URL
- **THEN** the form gets a new submission id

#### Scenario: Form with a single page

- **WHEN** a form with one page and no review page is submitted
- **THEN** the submission carries a submission id

#### Scenario: Malformed id is replaced

- **WHEN** the posted submission id is not a well-formed UUID
- **THEN** the form gets a new submission id, and the malformed value is not passed on

#### Scenario: Id is not an answer

- **WHEN** the review page of a form is shown and the form is submitted
- **THEN** the submission id is not listed among the answers and is not among the submitted values

#### Scenario: Headless frontend

- **WHEN** a frontend posts to the submit API with a well-formed `_submissionId`, and later posts again with the same one
- **THEN** both submissions carry that id; a post without one gets a new id

### Requirement: One submission per submission id

For each submission id, the part and the submit API SHALL call the integration's `post` and emit the submission event at most once with a successful result, unless the first `post` runs over 60 seconds. A submission whose id has already succeeded SHALL NOT call `post` or emit the event again, and SHALL give the user the same outcome as the first: the same redirect URL, or the success page. This SHALL hold across the nodes of a cluster for at least 24 hours after the first success.

#### Scenario: Resubmitting after success

- **WHEN** a submission succeeded with a redirect to `https://pay.example.com/session/123`, and the same filled-in form is submitted again with the same submission id
- **THEN** `post` is not called, no event is emitted, and the user is redirected to `https://pay.example.com/session/123`

#### Scenario: Resubmitting after success without a redirect

- **WHEN** a submission succeeded and the user ended on the success page, and the same submission id is posted again
- **THEN** `post` is not called, no event is emitted, and the user is redirected to the success page

#### Scenario: Repeat through the submit API

- **WHEN** a frontend posts to the submit API twice with the same `_submissionId`, and the first succeeded with a `redirect`
- **THEN** `post` is called once, no second event is emitted, and both answers are `{ "status": "submitted", "redirect": … }` with the same URL

#### Scenario: Repeat of the last page of a multi-page form

- **WHEN** a form with three pages and no review page was submitted from page 3, and page 3 is posted again with the same submission id after the saved answers were deleted
- **THEN** the post gets the first submission's outcome, not validation errors for pages 1 and 2

#### Scenario: Repeat on a site with Turnstile

- **WHEN** the site uses Turnstile and the browser posts the submitting page twice with the same Turnstile token, and the first submission succeeded
- **THEN** the second gets the first submission's outcome, not the Turnstile error

#### Scenario: First post is rejected by Turnstile while the repeat waits

- **WHEN** a repeat waits for the first post, and the first is rejected by Turnstile and releases its claim
- **THEN** the repeat claims the submission id and is validated and verified as a new attempt

#### Scenario: Double click with an invalid answer

- **WHEN** a submitting page with an invalid answer is posted twice within milliseconds with the same submission id
- **THEN** both posts are shown the page with the validation errors and no Turnstile error, and `post` is not called

#### Scenario: Repeat on another node

- **WHEN** the first submission was handled by one node of a cluster and the repeat arrives at another node
- **THEN** the repeat gets the first submission's outcome, and `post` is not called again

### Requirement: Going back after submitting

When the browser shows a stored copy of a form page or the review page whose form was submitted, for example after the back button, the page SHALL be loaded again from the server with a GET when scripts run, so that it shows the form as it stands: empty with a new submission id after a successful submission. Sites that use Turbo SHALL NOT show a cached copy of the form view's pages.

#### Scenario: Back from the success page

- **WHEN** the user submits a one-page form with scripts running, reaches the success page, and presses the back button
- **THEN** the form is shown with empty fields and a new submission id, whether or not the browser had kept a copy of the page

#### Scenario: Back to a page that was shown with errors

- **WHEN** the user corrected a validation error on the submitting page, submitted it, and presses the back button on the success page, and the browser restores its stored copy of the page with errors
- **THEN** the page is loaded again with a GET, not posted again, and shows an empty form

#### Scenario: Back to an earlier page in the middle of a form

- **WHEN** the user goes from page 1 to page 2 and presses the back button, and the browser restores its stored copy of page 1
- **THEN** page 1 is loaded again and shows the saved answers

#### Scenario: Site that uses Turbo

- **WHEN** a site loads Turbo, and the user presses the back button after submitting the form
- **THEN** Turbo fetches the page from the server instead of showing its cached copy

### Requirement: Answered repeats

A post SHALL be called an answered repeat when it gets an earlier submission's outcome with the same submission id, at once or after waiting, or when its wait for that outcome times out. A post that found a `failed` record when it claimed the id, or that waited and then claimed the id after a release or a stale claim, SHALL NOT be an answered repeat: it is a new attempt.

#### Scenario: Waited, then claimed

- **WHEN** a repeat waits, and the first post releases its claim after failing validation
- **THEN** the repeat is not an answered repeat, and is validated as a new attempt

### Requirement: Repeat while the first submission is being handled

While another submission with the same id has been handled for less than 60 seconds, the part and the submit API SHALL NOT call `post` for a new one. It SHALL wait at most 10 seconds for the first to finish and give the user its outcome. If the first releases its claim, or its claim goes stale, the waiting post SHALL be a new attempt. If the first does not finish in time, the user SHALL get the failure message with status 500, and the posted answers SHALL be shown again but not saved.

#### Scenario: Double click on a full-page submit

- **WHEN** the browser sends the submitting page twice within a second, abandons the first request and shows the response to the second
- **THEN** `post` is called once, and the second response redirects the user to the same destination as the first

#### Scenario: First submission is slow

- **WHEN** a repeat arrives and the first submission's `post` is still running after 10 seconds
- **THEN** the repeat shows the failure message with status 500 without calling `post`, with its posted answers shown again and the saved answers unchanged

#### Scenario: Repeat of the last page times out

- **WHEN** page 3 of a form without a review page is posted again while the first submission with that id is still running after 10 seconds
- **THEN** the page is shown with the general failure message, not validation errors for pages 1 and 2
- **AND** its posted answers are shown again, and the saved answers are not changed

#### Scenario: Repeat through the submit API times out

- **WHEN** a frontend posts to the submit API with a `_submissionId` whose first submission is still running after 10 seconds
- **THEN** the API answers with status 500 and `{ "status": "failed", "message": <the general message> }`, without calling `post`

#### Scenario: First submission has run for more than 60 seconds

- **WHEN** a repeat arrives and the first submission started more than 60 seconds ago without finishing
- **THEN** the repeat is handled as a new attempt: it is validated and verified by the spam prevention as any new post, and then calls `post` with the same submission id

#### Scenario: First submission fails while the repeat waits

- **WHEN** a repeat is waiting and the first submission's `post` fails
- **THEN** the repeat shows the same failure as the first, without calling `post`
- **AND** the repeat's posted answers are shown again but not saved, since it was not verified with Turnstile

### Requirement: Retry after a failed submission

When an attempt's outcome is a failure (`post` fails, or returns an unusable redirect), the part and the submit API SHALL NOT record the id as succeeded, so that submitting again calls `post` again with the same id. The failure message the part shows when the integration gives none SHALL say that the form could not be confirmed as sent and that the answers are kept, so the user can try again. It SHALL NOT claim that the form was not sent, nor promise that trying again cannot create a duplicate.

#### Scenario: Retry through the submit API

- **WHEN** a frontend posts to the submit API, `post` fails, and the frontend posts again with the same `_submissionId`
- **THEN** `post` is called again with the same submission id

#### Scenario: Integration times out

- **WHEN** `post` returns status 504 because the receiving system did not answer in time, and the user submits again
- **THEN** `post` is called again with the same submission id

#### Scenario: Earlier attempt did succeed at the receiver

- **WHEN** the first attempt failed, the retry's `post` finds that the receiver already has the submission with this id and returns the same redirect as it would have the first time
- **THEN** the user is redirected to that destination and one submission event is emitted

#### Scenario: General failure message

- **WHEN** `post` throws and the user sees the general failure message
- **THEN** the message says the form could not be confirmed as sent and the user can try again, without claiming it was not sent or promising that a retry cannot create a duplicate

#### Scenario: Waiting repeat gives up

- **WHEN** a repeat stops waiting after 10 seconds and the first submission succeeds a moment later
- **THEN** the message the repeat showed was not untrue, and submitting again redirects the user to the first submission's destination without calling `post`

### Requirement: Separate submissions are never merged

Submissions SHALL be recognised as repeats only by their submission id, never by their values. Two submissions with different submission ids SHALL each call `post` and emit an event, also when every answer is the same.

#### Scenario: Same answers sent twice on purpose

- **WHEN** a user submits a form, opens the form again from its URL, fills in exactly the same answers and submits
- **THEN** the second submission has a new submission id, `post` is called for it and a second event is emitted

### Requirement: Repeated presses of the submit button

After the user has submitted a form page or the review page, the browser SHALL ignore further submits of that form until a response is shown. The submit button SHALL stay enabled. When such a page is shown again from the browser's history, it SHALL be loaded again when scripts run (see "Going back after submitting"), and it SHALL be possible to submit it again when they do not.

#### Scenario: Several presses in a row

- **WHEN** the user presses the submit button three times quickly
- **THEN** the browser sends one request, and the button is never disabled

#### Scenario: Submit before Turnstile is ready

- **WHEN** the site uses Turnstile and the user presses submit before Turnstile has a token
- **THEN** the form is sent once when the token arrives

#### Scenario: Back to the page after submitting

- **WHEN** scripts do not run, the user goes back to the submitting page with the browser's back button after a submission, the browser shows its stored copy, and the user presses submit
- **THEN** the form is submitted, and the part handles it as a repeat of the same submission id

#### Scenario: Page without scripts

- **WHEN** the browser runs no scripts and the user presses submit twice
- **THEN** the second request is handled as a repeat on the server, and `post` is called once

## MODIFIED Requirements

### Requirement: Answers kept after a failed submission

When the integration's `post` fails, the answers posted from the submitting page by the post that called `post` SHALL be saved with the other saved answers, so they are still there when the user follows an error link to an earlier page and comes back.

#### Scenario: User fixes an earlier page and comes back

- **WHEN** `post` fails with an error for a field on page 1, after the user submitted page 3 of a form without a review page, and the user follows the link to page 1, fixes it and goes on to page 3
- **THEN** page 3 shows the answers the user gave there before

#### Scenario: Answered repeat of a failed submission

- **WHEN** a repeat gets the replayed failure of the first submission with its id, or its wait times out
- **THEN** its posted answers are shown again but not saved, since it called no `post` and was not verified with Turnstile

### Requirement: Page sequence

The part SHALL treat a form as an ordered sequence of pages: every form page in the order the editor defined them, then the review page if it is enabled, then the success page. The `page` query parameter (1-based) SHALL select which page is shown. A GET of a form page numbered above 1, or of the review page, without saved answers SHALL redirect to `page=1`, except in Content Studio's edit mode and the form picker.

#### Scenario: No page parameter

- **WHEN** the form is requested without a `page` parameter
- **THEN** the page chosen in the part's "First page" setting is shown, which is the first form page by default

#### Scenario: Form with two pages and a review page

- **WHEN** a form has two form pages and the review page enabled
- **THEN** `page=1` and `page=2` show the form pages, `page=3` shows the review page and `page=4` shows the success page

#### Scenario: Page parameter that is not a number

- **WHEN** the form is requested with `page=abc`
- **THEN** the page chosen in the part's "First page" setting is shown, as if no `page` parameter was given

#### Scenario: Page number past the end

- **WHEN** the requested page number is greater than the number of pages
- **THEN** the user is redirected to page 1

#### Scenario: Later page without saved answers

- **WHEN** `page=3` of a form with three form pages is requested in a session without saved answers, for example after going back from the success page
- **THEN** the user is redirected to `page=1`

#### Scenario: Edit link from the preview

- **WHEN** the part's "First page" setting is "Preview", and the user follows the preview's edit link to `page=1` before anything is saved
- **THEN** page 1 is shown, not redirected

#### Scenario: Success page without saved answers

- **WHEN** the success page is requested after a successful submission, when the saved answers have been deleted
- **THEN** the success page is shown

### Requirement: Validation of a form page

When a form page is submitted, the part SHALL validate the fields of that page against their rules, except an answered repeat of the submitting page (see "Answered repeats"). If any rule fails, the same page SHALL be shown again with HTTP status 400, the values preserved, an error summary linking to each failing field, and the error on each failing field. Error messages SHALL use the form's locale (content language, then site language).

#### Scenario: Required field left empty

- **WHEN** the user submits a page with a required field empty
- **THEN** the page is shown again with status 400 and the error for that field
- **AND** the values are not saved and the user does not advance

#### Scenario: Repeat of the submitting page after success

- **WHEN** the last form page of a form without a review page is posted again with the submission id of a submission that succeeded
- **THEN** it is not validated, and gets the first submission's outcome

### Requirement: Submission event

When a submission succeeds (validation passes and the integration's `post`, if any, succeeds), the part SHALL emit a non-distributed `form.submit` event containing the submission id, the id of the form's nearest site (the request's site for a form outside any site), the form's content id, the branch, the logged-in user's key if any, the selected integration if any, the form's field definitions, and the submitted values. Values of choice fields SHALL be the selected options' texts.

#### Scenario: Anonymous visitor submits

- **WHEN** a visitor who is not logged in submits the form
- **THEN** the event is emitted without a user key

#### Scenario: Integration refuses the submission

- **WHEN** the integration's `post` fails
- **THEN** no event is emitted

#### Scenario: Repeated submission

- **WHEN** the same filled-in form is submitted twice and the first submission succeeded
- **THEN** only one event is emitted, carrying the submission id

### Requirement: Submitting the form

The last page before the success page SHALL submit the form: the review page when enabled, otherwise the last form page. Unless it is an answered repeat, it SHALL validate all pages again; if they pass and the integration's `post`, if any, succeeds, it SHALL delete the saved answers, emit the submission event and redirect (HTTP 303) to the destination. If validation fails, the page SHALL be shown again with status 400 and the errors, and nothing is emitted.

#### Scenario: Valid submission from the review page

- **WHEN** the user submits the review page and all answers are valid
- **THEN** the saved answers are deleted, the submission event is emitted and the user is redirected to the destination after submission

#### Scenario: Form without review page

- **WHEN** the review page is disabled and the user submits a valid last form page
- **THEN** the form is submitted and the user is redirected to the destination after submission

#### Scenario: Invalid answer from an earlier page

- **WHEN** the submitting page is posted and a field on an earlier page fails validation
- **THEN** the form is not submitted and the errors are shown

#### Scenario: Integration handles the submission

- **WHEN** the user submits a valid form whose integration's `post` succeeds
- **THEN** `post` is called before the event is emitted, and the user is redirected to the destination after submission

#### Scenario: Integration refuses the submission

- **WHEN** the user submits a valid form whose integration's `post` fails
- **THEN** no event is emitted, the saved answers are kept and the user is not redirected

#### Scenario: Repeat of a successful submission

- **WHEN** the submitting page is posted again with a submission id that already succeeded
- **THEN** `post` is not called, no event is emitted, and the user is redirected to the same destination as the first time

### Requirement: Read-only preview of answers

The part SHALL be able to show a form's current values read-only, so an application can build a settings page that displays the current settings first and lets the user choose to edit them. When the part's "First page" setting is "Preview", or `page=0` is requested, the part SHALL show the values as a review without title or submit button, with "edit" links leading to page 1.

#### Scenario: Part configured with Preview as first page

- **WHEN** the form is requested without a `page` parameter and "First page" is "Preview"
- **THEN** the values are listed read-only with an edit link above and below

#### Scenario: Settings page shows the current settings

- **WHEN** the form's integration prepopulates the fields with the user's current settings and "First page" is "Preview"
- **THEN** the user sees their current settings read-only before any form is shown

#### Scenario: User chooses to edit

- **WHEN** the user follows an edit link from the preview
- **THEN** the first form page is shown with the current values filled in

#### Scenario: User saves the edited settings

- **WHEN** the user has edited the values and submits the form, and the integration's `post` returns no `redirect`
- **THEN** the form is submitted like any other form and the user ends on the success page, not back on the preview

#### Scenario: User saves and returns to the preview

- **WHEN** the user submits the edited values and the integration's `post` saves them and returns a `redirect` to the form's URL with `page=0`
- **THEN** the user ends on the read-only preview showing the values the integration now prepopulates
