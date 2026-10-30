[#import "../fields/fields.ftlh" as Field]

[#macro render field errors={}]
  [#assign ariaDescribedBy=Field.ariaDescribedBy(field, errors)]

  [@Field.render field errors]
    <select
      id="${field.id}"
      name="${field.name}"
      class="ds-input"
      [#if field.autocomplete?has_content]autocomplete="${field.autocomplete}"[/#if]
      [#if field.required!false]aria-required="true"[/#if]
      [#if errors[field.name]??]aria-invalid="true"[/#if]
      [#if ariaDescribedBy?has_content]aria-describedby="${ariaDescribedBy}"[/#if]>

      [#-- Without an empty choice the browser selects the first option. An optional field could then not be left
           unanswered, and a required field would be answered without the user making a choice. --]
      <option value="">${portal.localize("part.formView.selectEmptyOption")}</option>

      [#list field.options![] as option]
        <option
          value="${option.value}"
          [#if option.value == field.value!]selected[/#if]>

          ${option.text}
        </option>
      [/#list]
    </select>
  [/@Field.render]
[/#macro]
