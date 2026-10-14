[#import "../input-field/input-field.ftlh" as Field]

[#macro render field errors={}]
  [#assign ariaDescribedBy=Field.ariaDescribedBy(field, errors)]

  <fieldset
    class="ds-fieldset"
    [#if ariaDescribedBy?has_content]aria-describedby="${ariaDescribedBy}"[/#if]>

    <legend class="ds-label">${field.label}</legend>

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
          type="checkbox"
          class="ds-input"
          id="${id}"
          name="${field.name}"
          value="${option.value}"
          [#if (field.required!false) && (field.options![])?size == 1]aria-required="true"[/#if]
          [#if errors[field.name]??]aria-invalid="true"[/#if]
          [#if option.checked!false]checked[/#if] />

        <label
          for="${id}"
          class="ds-label"
          data-weight="regular">

          ${option.text}
        </label>
      </div>
    [/#list]
  </fieldset>
[/#macro]
