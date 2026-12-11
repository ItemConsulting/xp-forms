import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SUBMISSION_ID_FIELD, toSubmissionId, withoutSubmissionId } from "/lib/forms/submission-id";

const NEW_ID = "11111111-2222-4333-8444-555555555555";

describe("toSubmissionId", () => {
  it("keeps a posted id that is a well-formed UUID", () => {
    assert.equal(toSubmissionId("3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90", NEW_ID), "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90");
  });

  it("replaces an empty value, a missing one and anything else with the new id", () => {
    for (const posted of ["", undefined, "abc<script>", ["3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90"], "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90\n"]) {
      assert.equal(toSubmissionId(posted, NEW_ID), NEW_ID, String(posted));
    }
  });
});

describe("withoutSubmissionId", () => {
  it("removes the submission id and keeps every answer", () => {
    assert.deepEqual(withoutSubmissionId({ [SUBMISSION_ID_FIELD]: NEW_ID, email: "kari@example.com", colours: ["red"] }), {
      email: "kari@example.com",
      colours: ["red"],
    });
  });
});
