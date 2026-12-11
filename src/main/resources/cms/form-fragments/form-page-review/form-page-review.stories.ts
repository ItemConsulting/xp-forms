import preview from "#storybook/preview";
import type { PageReview, PostedField } from "./form-page-review.freemarker";
import id from "./form-page-review.ftlh";

// Every field's raw values, also the hidden field `source`, which is not listed
const postedFields: PostedField[] = [
  { name: "name", values: ["Homer Simpson"] },
  { name: "email", values: ["chunkylover53@aol.com"] },
  { name: "phone", values: ["555-3223"] },
  { name: "address", values: ["742 Evergreen Terrace\nSpringfield"] },
  { name: "position", values: ["nuclear", "astronaut", "bartender", "car", "isp", "mascot", "union"] },
  { name: "institution", values: ["Graduated Springfield High"] },
  { name: "source", values: ["campaign"] },
];

const meta = preview.meta<PageReview>({
  title: "Part/Form View",
  parameters: {
    server: {
      id,
    },
  },
});

export const reviewPage = meta.story({
  args: {
    headingLevelInt: 2,
    sectionHeadingLevelInt: 3,
    backUrl: "#",
    editUrl: "#",
    title: "Check your answers before sending your application",
    frameId: "frame",
    isPreviewReviewPage: false,
    sections: [
      {
        title: "Personal details",
        fields: [
          {
            id: "field-1",
            label: "Name",
            texts: ["Homer Simpson"],
          },
          {
            id: "field-2",
            label: "Email address",
            texts: ["chunkylover53@aol.com"],
          },
          {
            id: "field-3",
            label: "Phone number",
            texts: ["555-3223"],
          },
          {
            id: "field-4",
            label: "Address",
            texts: ["742 Evergreen Terrace\nSpringfield"],
          },
        ],
      },
      {
        title: "Work experience",
        fields: [
          {
            id: "work-experience-1",
            label: "Position",
            texts: [
              "Nuclear Technician",
              "Astronaut for NASA",
              "Bartender",
              "Car designer",
              "Internet Service Provider",
              'Mascot, known as "Dancing Homer"',
              "Union leader",
            ],
          },
        ],
      },
      {
        title: "Education",
        fields: [
          {
            id: "education-1",
            label: "Institution",
            texts: ["Graduated Springfield High"],
          },
        ],
      },
    ],
    postedFields,
    submitButtonText: "Accept and send",
    pageId: "page-review",
    errors: {},
    errorLinks: {},
    submissionId: "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90",
    fullPageSubmit: false,
    spamPreventionConfig: {
      type: "none",
    },
  },
});

/** The review page, when the form's integration has `post`: the form makes a full page load, not a Turbo visit */
export const reviewPageWithoutTurbo = reviewPage.extend({
  args: {
    fullPageSubmit: true,
  },
});

/** The read-only preview of the answers, with the edit links above and below */
export const reviewPagePreview = reviewPage.extend({
  args: {
    isPreviewReviewPage: true,
    sectionHeadingLevelInt: 2,
  },
});

/**
 * The rows an integration's `review` returned: day, month and year combined into one row, a new section, a row without
 * texts, and a section without a title. Markup in a label, a text and a section title is shown as it is.
 */
export const reviewPageCustomized = reviewPage.extend({
  args: {
    sections: [
      {
        title: "Personal details",
        fields: [
          { id: "page-review-name", label: "Name", texts: ["Homer Simpson"] },
          { id: "page-review-row-1", label: "Date of birth", texts: ["12 May 1956"] },
          { id: "page-review-row-2", label: "<i>Address</i>", texts: ["<b>742 Evergreen Terrace</b>, Springfield"] },
        ],
      },
      {
        title: "<script>Summary</script>",
        fields: [{ id: "page-review-row-3", label: "Children", texts: [] }],
      },
      {
        title: "",
        fields: [{ id: "page-review-row-4", label: "Note", texts: ["Listed without a heading"] }],
      },
    ],
  },
});
