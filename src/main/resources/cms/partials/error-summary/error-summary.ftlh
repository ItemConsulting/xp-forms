[#--
  "errors" are linked to their fields: to the anchor of the field on this page, or to the URL in "links", for fields
  that are not on this page. "unlinkedErrors" are listed without a link: errors for names that are not visible fields
  of the form, such as a hidden field, the Turnstile check, or a name an integration made up.

  "message" is shown first, without a link. With "submitFailed" and no message, the general failure message is shown
  in its place. With "turnstileFailed", the Turnstile failure message is listed without a link. Every text is escaped,
  so markup in a message from an integration is shown as text.
--]
[#macro render errors pageId links={} message="" submitFailed=false turnstileFailed=false unlinkedErrors={}]
  [#local linkedErrors = errors!{}]
  [#if linkedErrors?has_content || unlinkedErrors?has_content || message?has_content || submitFailed || turnstileFailed]
    <ds-error-summary class="ds-error-summary">
      <h2>${portal.localize("part.formView.thereIsAProblem")}</h2>

      [#if message?has_content]
        <p>${message}</p>
      [#elseif submitFailed]
        <p>${portal.localize("part.formView.submitFailed")}</p>
      [/#if]

      [#if linkedErrors?has_content || unlinkedErrors?has_content || turnstileFailed]
        <ul class="ds-list">
          [#list linkedErrors as key, values]
            [#list values![] as value]
              <li>
                <a
                  class="ds-link"
                  data-color="neutral"
                  href="${links[key]!("#" + pageId + "-" + key)}"
                  data-turbo="false">

                  ${value}
                </a>
              </li>
            [/#list]
          [/#list]
          [#list unlinkedErrors as key, values]
            [#list values![] as value]
              <li>${value}</li>
            [/#list]
          [/#list]
          [#if turnstileFailed]
            <li>${portal.localize("part.formView.verify.error.turnstile")}</li>
          [/#if]
        </ul>
      [/#if]
    </ds-error-summary>
  [/#if]
[/#macro]
