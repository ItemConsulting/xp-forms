[#-- @ftlvariable name="frameId" type="String" --]
[#-- @ftlvariable name="isPreviewReviewPage" type="Boolean" --]
[#-- @ftlvariable name="editUrl" type="String" --]
[#-- @ftlvariable name="backUrl" type="String" --]
[#-- @ftlvariable name="title" type="String" --]
[#-- @ftlvariable name="headingLevelInt" type="Integer" --]
[#-- @ftlvariable name="sectionHeadingLevelInt" type="Integer" --]
[#-- @ftlvariable name="sections" type="java.util.List" --]
[#-- @ftlvariable name="section.title" type="String" --]
[#-- @ftlvariable name="section.fields" type="java.util.List" --]
[#-- @ftlvariable name="field.id" type="String" --]
[#-- @ftlvariable name="field.label" type="String" --]
[#-- @ftlvariable name="field.name" type="String" --]
[#-- @ftlvariable name="field.values" type="java.util.List<String>" --]
[#-- @ftlvariable name="field.valuesResolved" type="java.util.List<String>" --]
[#-- @ftlvariable name="submitButtonText" type="String" --]
[#-- @ftlvariable name="errors" type="java.util.Map" --]
[#-- @ftlvariable name="errorLinks" type="java.util.Map" --]
[#-- @ftlvariable name="message" type="String" --]
[#-- @ftlvariable name="submitFailed" type="Boolean" --]
[#-- @ftlvariable name="turnstileFailed" type="Boolean" --]
[#-- @ftlvariable name="unlinkedErrors" type="java.util.Map" --]
[#-- @ftlvariable name="pageId" type="String" --]
[#-- @ftlvariable name="spamPreventionConfig" type="java.util.Map" --]
[#-- @ftlvariable name="submissionId" type="String" --]
[#-- @ftlvariable name="fullPageSubmit" type="Boolean" --]

[#import "../../partials/error-summary/error-summary.ftlh" as ErrorSummary]
[#import "../../partials/submit-form/submit-form.ftlh" as SubmitForm]

[#if isPreviewReviewPage]
  <div class="form-view--review">
    <a href="${editUrl}" class="forms--edit-link" data-turbo-frame="_self">
      ${portal.localize("part.formView.edit")}
    </a>

    [@listSections /]

    <a href="${editUrl}" class="forms--edit-link" data-turbo-frame="_self">
      ${portal.localize("part.formView.edit")}
    </a>
  </div>
[#else]
  <div class="form-view--review">
    [@SubmitForm.render
      frameId=frameId
      fullPageSubmit=fullPageSubmit!false
      submissionId=submissionId
      spamPreventionConfig=spamPreventionConfig
      submitButtonText=submitButtonText!"Send"]
      <a href="${backUrl}" rel="prev" class="ds-link" data-turbo-frame="_self">
        ${portal.localize("part.formView.back")}
      </a>

      [#-- After the back link and before the title, as on a form page --]
      [@ErrorSummary.render
        errors=errors
        pageId=pageId
        links=errorLinks!{}
        message=message!""
        submitFailed=submitFailed!false
        turnstileFailed=turnstileFailed!false
        unlinkedErrors=unlinkedErrors!{} /]

      [#-- The size follows the level, so the titles of all pages look the same.
         "?c" keeps the digit from being written in the numerals of the content language. --]
      <h${headingLevelInt?c} class="ds-heading" data-size="${(headingLevelInt == 1)?then("xl", "md")}">${title}</h${headingLevelInt?c}>

      [@listSections /]

      [#-- Create input-text fields to submit all values of the form, also those of hidden fields --]
      [#list sections as section]
        [#list section.fields![] as field]
          [#list field.values![] as value]
            <input type="hidden" name="${field.name}" value="${value}">
          [/#list]
        [/#list]
      [/#list]
    [/@SubmitForm.render]
  </div>
[/#if]

[#macro listSections]
  [#list sections as section]
    [#-- Hidden fields are not answers from the user, so they are not listed.
         A section without any other fields is left out. --]
    [#list (section.fields![])?filter(field -> !(field.hidden!false))]
      <div class="form-view--review-section">
        <h${sectionHeadingLevelInt?c}>${section.title!}</h${sectionHeadingLevelInt?c}>

        <dl>
          [#items as field]
            <dt id="${field.id}">${field.label!}</dt>

            [#list field.valuesResolved![] as valueResolved]
              <dd>
                [#-- Each line is escaped, since the answers come from the user --]
                [#list (valueResolved!"")?split("\n") as line]${line}[#sep]<br>[/#sep][/#list]
              </dd>
            [#else]
              <dd><i>${portal.localize("part.formView.notProvided")}</i></dd>
            [/#list]
          [/#items]
        </dl>
      </div>
    [/#list]
  [/#list]
[/#macro]
