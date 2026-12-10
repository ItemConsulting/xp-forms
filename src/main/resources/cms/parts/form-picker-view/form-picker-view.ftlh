[#-- @ftlvariable name="picker" type="java.util.Map" --]
[#-- @ftlvariable name="headingLevelInt" type="Integer" --]

[#import "../../form-fragments/input-radiobuttons/input-radiobuttons.ftlh" as RadioButtons]

[#--
  Renders a form picker, and below it, in its own turbo-frame, what is chosen in it: another form picker or a form.
  Changing the choice only replaces the frame, so the radio buttons the user is using are not rendered again.
--]
[#macro renderPicker level]
  [#if level.title?has_content || level.text?has_content]
    <div class="html-area">
      [#if level.title?has_content]
        <h${headingLevelInt?c} class="ds-heading" data-size="${(headingLevelInt == 1)?then("xl", "md")}">${level.title}</h${headingLevelInt?c}>
      [/#if]

      ${level.text!?no_esc!}
    </div>
  [/#if]

  <submit-form-on-change>
    <form method="get" data-turbo-frame="${level.frameId}">
      [#list level.hiddenValues![] as hiddenValue]
        <input type="hidden" name="${hiddenValue.name}" value="${hiddenValue.value}">
      [/#list]

      [@RadioButtons.render level.field + { "label": level.field.label!portal.localize("part.formPickerView.label") } /]

      <button type="submit" class="ds-button">
        ${portal.localize("part.formPickerView.submit")}
      </button>
    </form>
  </submit-form-on-change>

  <turbo-frame id="${level.frameId}" class="forms-picker-view__frame" data-turbo-action="advance">
    [#if level.next??]
      [@renderPicker level.next /]
    [#elseif level.formView?has_content]
      ${level.formView?no_esc}
    [/#if]
  </turbo-frame>
[/#macro]

<div class="forms forms-picker-view">
  [@renderPicker picker /]
</div>
