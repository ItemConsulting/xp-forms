[#import "../spam-prevention/spam-prevention.ftlh" as SpamPrevention]

[#--
  The form of a page that is posted: the page's own content, then the submission id, the spam prevention and the
  submit button. With "fullPageSubmit", the post is a full page load, so the browser follows the redirect itself, also
  to another domain, which a Turbo visit cannot. A frame takes over a form that targets it even with
  data-turbo="false", so a full page load targets no frame.
--]
[#macro render frameId fullPageSubmit submissionId spamPreventionConfig submitButtonText]
  <form method="post" data-submit-once[#if fullPageSubmit] data-turbo="false"[#else] data-turbo-frame="${frameId}"[/#if]>
    [#nested]

    [#-- The id of the filled-in form, so a repeated submission is recognised --]
    <input type="hidden" name="_submissionId" value="${submissionId}" />

    [@SpamPrevention.render spamPreventionConfig /]

    <button type="submit" class="ds-button">${submitButtonText}</button>
  </form>
[/#macro]
