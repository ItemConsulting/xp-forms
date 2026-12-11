[#-- @ftlvariable name="frameId" type="String" --]
[#-- @ftlvariable name="pageId" type="String" --]
[#-- @ftlvariable name="errors" type="java.util.Map" --]
[#-- @ftlvariable name="errorLinks" type="java.util.Map" --]
[#-- @ftlvariable name="message" type="String" --]
[#-- @ftlvariable name="submitFailed" type="Boolean" --]
[#-- @ftlvariable name="turnstileFailed" type="Boolean" --]
[#-- @ftlvariable name="unlinkedErrors" type="java.util.Map" --]
[#-- @ftlvariable name="backUrl" type="String" --]
[#-- @ftlvariable name="title" type="String" --]
[#-- @ftlvariable name="headingLevelInt" type="Integer" --]
[#-- @ftlvariable name="text" type="String" --]
[#-- @ftlvariable name="fields" type="java.util.List" --]
[#-- @ftlvariable name="spamPreventionConfig" type="java.util.Map" --]
[#-- @ftlvariable name="submissionId" type="String" --]
[#-- @ftlvariable name="fullPageSubmit" type="Boolean" --]
[#-- @ftlvariable name="submitButtonText" type="String" --]

[#import "../input-text/input-text.ftlh" as Input]
[#import "../input-text-area/input-text-area.ftlh" as TextArea]
[#import "../input-select/input-select.ftlh" as Select]
[#import "../input-checkboxes/input-checkboxes.ftlh" as Checkboxes]
[#import "../input-radiobuttons/input-radiobuttons.ftlh" as RadioButtons]
[#import "../../partials/error-summary/error-summary.ftlh" as ErrorSummary]
[#import "../../partials/submit-form/submit-form.ftlh" as SubmitForm]

[@SubmitForm.render
  frameId=frameId
  fullPageSubmit=fullPageSubmit!false
  submissionId=submissionId
  spamPreventionConfig=spamPreventionConfig
  submitButtonText=submitButtonText]
  [#if backUrl?has_content]
    <a href="${backUrl}" rel="prev" class="ds-link" data-turbo-frame="_self">
      ${portal.localize("part.formView.back")}
    </a>
  [/#if]

  [@ErrorSummary.render
    errors=errors
    pageId=pageId
    links=errorLinks!{}
    message=message!""
    submitFailed=submitFailed!false
    turnstileFailed=turnstileFailed!false
    unlinkedErrors=unlinkedErrors!{} /]

  [#if title?has_content || text?has_content]
    <div class="html-area">
      [#if title?has_content]
        [#-- The size follows the level, so the titles of all pages look the same.
           "?c" keeps the digit from being written in the numerals of the content language. --]
        <h${headingLevelInt?c} class="ds-heading" data-size="${(headingLevelInt == 1)?then("xl", "md")}">${title}</h${headingLevelInt?c}>
      [/#if]

      ${text!?no_esc!}
    </div>
  [/#if]

  [#list fields![] as field]
    [#switch field.type]
      [#case "text"]
        [@Input.render field errors /]
        [#break]
      [#case "textarea"]
        [@TextArea.render field errors /]
        [#break]
      [#case "select"]
        [@Select.render field errors /]
        [#break]
      [#case "checkboxes"]
        [@Checkboxes.render field errors /]
        [#break]
      [#case "radiobuttons"]
        [@RadioButtons.render field errors /]
        [#break]
      [#case "hidden"]
        <input type="hidden" name="${field.name}" value="${field.value!""}" />
        [#break]
    [/#switch]
  [/#list]
[/@SubmitForm.render]
