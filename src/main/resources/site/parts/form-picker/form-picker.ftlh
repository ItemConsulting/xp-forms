[#-- @ftlvariable name="title" type="String" --]
[#-- @ftlvariable name="text" type="String" --]
[#-- @ftlvariable name="frameId" type="String" --]
[#-- @ftlvariable name="field" type="java.util.Map" --]
[#-- @ftlvariable name="submitButtonText" type="String" --]
[#-- @ftlvariable name="formView" type="String" --]

[#import "../../partials/input-radiobuttons/input-radiobuttons.ftlh" as RadioButtons]

<div class="forms forms-picker">
  <div class="html-area">
    [#if title?has_content]
      <h2 class="ds-heading" data-size="md">${title}</h2>
    [/#if]

    ${text!?no_esc!}
  </div>

  <submit-form-on-change>
    <form method="get" data-turbo-frame="${frameId}">
      [@RadioButtons.render field /]

      <button type="submit" class="ds-button">
        ${submitButtonText}
      </button>
    </form>
  </submit-form-on-change>

  <turbo-frame id="${frameId}" data-turbo-action="advance">
    [#if formView?has_content]
      ${formView?no_esc}
    [/#if]
  </turbo-frame>
</div>
