[#import "../fields/fields.ftlh" as Field]

[#macro render field errors={}]
  [#assign ariaDescribedBy=Field.ariaDescribedBy(field, errors)]

  <fieldset
    class="ds-fieldset"
    role="radiogroup"
    [#if field.required!false]aria-required="true"[/#if]
    [#if ariaDescribedBy?has_content]aria-describedby="${ariaDescribedBy}"[/#if]>

    [#-- Form fields always have a label. A form picker saved before its label was required may have none. --]
    [#if field.label?has_content]
      <legend class="ds-label">${field.label}</legend>
    [/#if]

    [#if field.helpText?has_content]
      [#-- A <div>, since the help text is rich text that consists of paragraphs of its own --]
      <div id="${field.id}-help-text" data-field="description">
        ${field.helpText?no_esc}
      </div>
    [/#if]

    [@Field.renderErrorList field errors /]

    [#list field.options![] as option]
      [#-- The first option has the id of the field, so that the link in the error summary moves focus to it --]
      [#assign id=(option_index == 0)?then(field.id, field.id + "-" + option_index)]
      <div class="ds-field">
        <input
          type="radio"
          class="ds-input"
          id="${id}"
          name="${field.name}"
          value="${option.value}"
          [#if errors[field.name]??]aria-invalid="true"[/#if]
          [#if option.checked!false]checked[/#if] />

        <label
          class="ds-label"
          for="${id}">

          ${option.text}
        </label>
      </div>
    [/#list]
 </fieldset>
[/#macro]

