import type { Request, Response } from "@enonic-types/core";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { getFormOfSite, REVIEW_API } from "/lib/forms/api-form";
import { getLocale } from "/lib/forms/locale";
import {
  getListedRows,
  type ReviewListing,
  toListingParams,
  toResolvedPageRows,
  toReviewListing,
} from "/lib/forms/review-listing";

/*
  A frontend that renders the form itself posts the answers of every page here when the visitor reaches the review
  step, as form parameters (application/x-www-form-urlencoded), the same way as it posts them to the submit API. The
  form's id is the last segment of the path, as in ".../_/no.item.forms:review/<id>" (see /lib/forms/api-form).

  The answer is the listing the form's review page would show for the same answers: the rows of the form type's
  `review`, or else the visible fields, in sections. It is display only: nothing is validated, checked for spam, saved
  or sent, and parameters that are not fields (the submission id, the honeypot, a Turnstile token) are ignored. It has
  no interface texts, which the frontend brings itself.
*/

export function POST(req: Request<{ params: SubmittedValues }>): Response {
  const form = getFormOfSite(req, REVIEW_API);

  if (!form) {
    return { status: 404 };
  }

  // FormValidator found problems with the form when it was saved, which Content Studio shows. It cannot be sent.
  if (!form.content.valid) {
    throw new Error(`The form ${form.content._id} is not valid`);
  }

  const listing = toListingParams(form.content, req.params, getLocale(form));

  return json(toReviewListing(getListedRows(listing, toResolvedPageRows(listing))));
}

function json(body: ReviewListing): Response {
  return {
    status: 200,
    contentType: "application/json",
    headers: {
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(body),
  };
}
