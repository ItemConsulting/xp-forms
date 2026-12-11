package no.item.forms;

import com.enonic.xp.app.Application;
import com.enonic.xp.app.ApplicationKey;
import com.enonic.xp.app.ApplicationService;
import com.enonic.xp.content.Content;
import com.enonic.xp.content.ContentId;
import com.enonic.xp.content.ContentNotFoundException;
import com.enonic.xp.content.ContentService;
import com.enonic.xp.portal.PortalRequest;
import com.enonic.xp.portal.PortalRequestAccessor;
import com.enonic.xp.portal.script.PortalScriptService;
import com.enonic.xp.resource.ResourceKey;
import com.enonic.xp.resource.ResourceService;
import com.enonic.xp.script.ScriptExports;
import com.enonic.xp.script.ScriptValue;
import com.enonic.xp.site.Site;
import no.item.forms.mapper.PortalRequestMapper;
import no.item.forms.record.ExtensionResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.function.BiFunction;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/*
  Runs the form types that apps register in forms/forms.js. Used by ExtensionsBean for the scripts of
  this app, and by FormValidator when a form is saved.

  Each method takes the id of the form, or null. The form types read the site's config from the
  current request, so they are run with the form's site in it. Guillotine is served outside any
  site, and would otherwise give them none. They also read their language from the request, so
  they are given the form's language, which the rest of the form is in. Saving a form happens
  outside any request, and they are given an empty one.
*/
public final class FormTypes {
  private static final Logger LOG = LoggerFactory.getLogger(FormTypes.class);

  private static final String SCRIPT_PATH = "forms/forms.js";

  private static final String EXTENSIONS_METHOD_NAME = "extensions";

  private final Supplier<ApplicationService> applicationService;

  private final Supplier<ResourceService> resourceService;

  private final Supplier<PortalScriptService> portalScriptService;

  private final Supplier<ContentService> contentService;

  public FormTypes(
    Supplier<ApplicationService> applicationService,
    Supplier<ResourceService> resourceService,
    Supplier<PortalScriptService> portalScriptService,
    Supplier<ContentService> contentService
  ) {
    this.applicationService = applicationService;
    this.resourceService = resourceService;
    this.portalScriptService = portalScriptService;
    this.contentService = contentService;
  }

  /** The form types of every installed app */
  public Stream<ExtensionResult> getAll(String formId) {
    FormContext form = getFormContext(formId);

    return applicationService.get().getInstalledApplications().stream()
            .map(Application::getKey)
            .flatMap(applicationKey -> executeMethod(applicationKey, form));
  }

  /** The form type with the id "<app>:<id>", from a run of only that app's form types */
  public Optional<ExtensionResult> get(String id, String formId) {
    String[] parts = id.split(":");

    if (parts.length != 2) {
      return Optional.empty();
    }

    return executeMethod(ApplicationKey.from(parts[0]), getFormContext(formId))
            .filter(res -> parts[1].equals(getIdFromScriptValue(res.value())))
            .findFirst();
  }

  /*
    Calls the member function `name` of the form type with the id "<app>:<id>", in the same run of that app's form
    types as `extensions(req)`, so it gets the same request: the form's site, and the app as the current app.

    `argument` builds the function's one argument from that request and the form's language, or is null for a
    function called without one. The result is empty when the form type, or a function by that name on it, is not
    found, and when the function returns undefined or null.
  */
  public Optional<ScriptValue> callMember(
    String id,
    String formId,
    String name,
    BiFunction<PortalRequest, Locale, Object> argument
  ) {
    String[] parts = id.split(":");

    if (parts.length != 2) {
      return Optional.empty();
    }

    return withFormRequest(ApplicationKey.from(parts[0]), getFormContext(formId), (request, form) ->
      executeExtensions(request.getApplicationKey(), new PortalRequestMapper(request, form.locale())).stream()
        .filter(res -> parts[1].equals(getIdFromScriptValue(res.value())))
        .findFirst()
        .flatMap(res -> executeMemberFunction(res.value(), name, argument == null ? null : argument.apply(request, form.locale())))
    );
  }

  private String getIdFromScriptValue(ScriptValue value) {
    return value.isObject() ? (String) value.getMap().get("id") : null;
  }

  // A function that returns undefined or null gives null, which is no result
  private Optional<ScriptValue> executeMemberFunction(ScriptValue definition, String name, Object argument) {
    ScriptValue func = definition.isObject() ? definition.getMember(name) : null;

    if (func == null || !func.isFunction()) {
      return Optional.empty();
    }

    return Optional.ofNullable(argument == null ? func.call() : func.call(argument));
  }

  private Stream<ExtensionResult> executeMethod(ApplicationKey applicationKey, FormContext form) {
    return withFormRequest(applicationKey, form, (request, formContext) ->
      executeExtensions(applicationKey, new PortalRequestMapper(request, formContext.locale()))
    ).stream();
  }

  /*
    Runs `action` with a copy of the current request (or an empty one) bound as the current request, with the app as
    the current app and the form and its site in it, so that the app's scripts read their config on the form's site,
    and getContent() gives the form. Without a form, the request's content and site stay.
  */
  private <T> T withFormRequest(ApplicationKey applicationKey, FormContext form, BiFunction<PortalRequest, FormContext, T> action) {
    PortalRequest currentRequest = PortalRequestAccessor.get();
    PortalRequest tmpPortalRequest = currentRequest != null ? copyPortalRequest(currentRequest) : new PortalRequest();
    tmpPortalRequest.setApplicationKey(applicationKey);
    if (form.site() != null) {
      tmpPortalRequest.setSite(form.site());
    }
    if (form.content() != null) {
      tmpPortalRequest.setContent(form.content());
    }

    // In XP 8 the request is a scoped value, which set() does not replace while it is bound
    return PortalRequestAccessor.callWith(tmpPortalRequest, () -> action.apply(tmpPortalRequest, form));
  }

  private List<ExtensionResult> executeExtensions(ApplicationKey applicationKey, PortalRequestMapper portalRequest) {
    ResourceKey resourceKey = ResourceKey.from(applicationKey, SCRIPT_PATH);
    if (resourceService.get().getResource(resourceKey).exists()) {
      ScriptExports scriptExports = portalScriptService.get().execute(resourceKey);
      if (scriptExports != null) {
        if (scriptExports.hasMethod(EXTENSIONS_METHOD_NAME)) {
          try {
            ScriptValue value = scriptExports.executeMethod(EXTENSIONS_METHOD_NAME, portalRequest);

            if (value != null) {
              return unwrapResultArrays(new ExtensionResult(applicationKey, value)).collect(Collectors.toList());
            }
          } catch (Exception e) {
            LOG.warn("{} function can not be extracted from {}", EXTENSIONS_METHOD_NAME, SCRIPT_PATH, e);
          }
        }
      }
    }

    return List.of();
  }

  /*
    Without a form, all are null, which leaves the content, site and language of the request. That is
    also the case for a form that is being created, and is validated before it is saved. The site is
    null when the form is not in a site, and the language when neither the form nor its site has one.
  */
  private FormContext getFormContext(String formId) {
    if (formId == null) {
      return new FormContext(null, null, null);
    }

    ContentId contentId = ContentId.from(formId);
    Content content;

    try {
      content = contentService.get().getById(contentId);
    } catch (ContentNotFoundException e) {
      return new FormContext(null, null, null);
    }

    Site site = contentService.get().getNearestSite(contentId);
    Locale locale = content.getLanguage() != null ? content.getLanguage() : site != null ? site.getLanguage() : null;

    return new FormContext(content, site, locale);
  }

  private record FormContext(Content content, Site site, Locale locale) {}

  private Stream<ExtensionResult> unwrapResultArrays(ExtensionResult result) {
    if (result == null) {
      return Stream.empty();
    } else if (result.value().isArray()) {
      return result.value().getArray().stream().map(value -> new ExtensionResult(result.key(), value));
    } else {
      return Stream.of(result);
    }
  }

  private PortalRequest copyPortalRequest(PortalRequest oldRequest) {
    PortalRequest portalRequest = new PortalRequest(oldRequest);

    portalRequest.setMode(oldRequest.getMode());
    portalRequest.setRepositoryId(oldRequest.getRepositoryId());
    portalRequest.setBranch(oldRequest.getBranch());
    portalRequest.setContentPath(oldRequest.getContentPath());
    portalRequest.setBaseUri(oldRequest.getBaseUri());
    portalRequest.setContextPath(oldRequest.getContextPath());
    portalRequest.setSite(oldRequest.getSite());
    portalRequest.setProject(oldRequest.getProject());
    portalRequest.setContent(oldRequest.getContent());
    portalRequest.setComponent(oldRequest.getComponent());
    portalRequest.setApplicationKey(oldRequest.getApplicationKey());
    portalRequest.setPageDescriptor(oldRequest.getPageDescriptor());
    portalRequest.setControllerScript(oldRequest.getControllerScript());
    portalRequest.setValidTicket(oldRequest.isValidTicket());

    return portalRequest;
  }
}
