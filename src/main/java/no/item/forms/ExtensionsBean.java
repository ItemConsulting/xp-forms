package no.item.forms;

import com.enonic.xp.app.ApplicationService;
import com.enonic.xp.content.ContentService;
import com.enonic.xp.portal.script.PortalScriptService;
import com.enonic.xp.resource.ResourceService;
import com.enonic.xp.script.ScriptValue;
import com.enonic.xp.script.bean.BeanContext;
import com.enonic.xp.script.bean.ScriptBean;
import no.item.forms.mapper.FormTypeMapper;
import no.item.forms.mapper.IntegrationsMapper;
import no.item.forms.mapper.MapMapper;
import no.item.forms.mapper.SubmitRequestMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Collections;
import java.util.Map;
import java.util.stream.Collectors;

/** The form types for the scripts of this app. Each method takes the id of the form, or null. */
public class ExtensionsBean implements ScriptBean {
  private static final Logger LOG = LoggerFactory.getLogger(ExtensionsBean.class);

  private FormTypes formTypes;

  @Override
  public void initialize(final BeanContext context) {
    this.formTypes = new FormTypes(
      context.getService(ApplicationService.class),
      context.getService(ResourceService.class),
      context.getService(PortalScriptService.class),
      context.getService(ContentService.class)
    );
  }

  public Object getIntegrations(String formId) {
    return formTypes.getAll(formId)
      .map(IntegrationsMapper::new)
      .collect(Collectors.toList());
  }

  // Runs only the app of the form type, once for both what it is and the schema it expects
  public Object getFormType(String id, String formId) {
    return formTypes.get(id, formId)
            .map(FormTypeMapper::new)
            .orElse(null);
  }

  /*
    Called in the same run as extensions(req), so values() runs with the form and its site in the request. Gives null
    when there is nothing to prepopulate, also when values() threw, which is logged here with the form type's id, so
    that the form can still be shown or read.
  */
  public Object getPrepopulationValues(String id, String formId) {
    try {
      return formTypes.callMember(id, formId, "values", null)
              // values() may return undefined (or something that is not an object) to prepopulate nothing
              .filter(ScriptValue::isObject)
              .map(res -> new MapMapper(res.getMap()))
              .orElse(null);
    } catch (Exception e) {
      LOG.error("The values function of the form type {} threw for the form {}", id, formId, e);
      return null;
    }
  }

  /*
    Calls the `post` function of the form type with the submission: `params` (the form's raw values) and `form` (see
    FormSubmitRequest in packages/lib-forms). Returns what it returned, null when it returned nothing or the form type
    has no `post`, or `{ threw: true }` when it threw, which is logged here with the form type's id.
  */
  public Object postSubmission(String id, String formId, ScriptValue params, ScriptValue form) {
    Map<String, Object> paramsMap = params != null && params.isObject() ? params.getMap() : Map.of();
    Map<String, Object> formMap = form != null && form.isObject() ? form.getMap() : Map.of();

    try {
      return formTypes.callMember(id, formId, "post", (request, locale) -> new SubmitRequestMapper(request, locale, paramsMap, formMap))
              .map(ExtensionsBean::toResult)
              .orElse(null);
    } catch (Exception e) {
      LOG.error("The post function of the form type {} threw", id, e);
      return new MapMapper(Map.of("threw", true));
    }
  }

  /*
    Calls the `review` function of the form type with `input` (see ReviewInput in packages/lib-forms), in the form's
    context. Returns `{ result }` with what it returned, so that a list or a string reaches the script as it is, or null
    when it returned nothing, the form type has no `review`, or it threw, which is logged here with the form type's id.
    Whether the result can be used is decided by the caller.
  */
  public Object getReviewRows(String id, String formId, ScriptValue input) {
    Map<String, Object> inputMap = input != null && input.isObject() ? input.getMap() : Map.of();

    try {
      return formTypes.callMember(id, formId, "review", (request, locale) -> new MapMapper(inputMap))
              .map(value -> new MapMapper(Collections.singletonMap("result", toPlain(value))))
              .orElse(null);
    } catch (Exception e) {
      LOG.error("The review function of the form type {} threw", id, e);
      return null;
    }
  }

  // A returned value as plain Java data, which MapMapper writes out: a map, a list, or the value itself
  private static Object toPlain(ScriptValue value) {
    if (value.isObject()) {
      return value.getMap();
    } else if (value.isArray()) {
      return value.getList();
    } else {
      return value.getValue();
    }
  }

  // What a function returned, for the scripts of this app: an object or a list as a copy, anything else as it is
  private static Object toResult(ScriptValue value) {
    return value.isObject() ? new MapMapper(value.getMap()) : toPlain(value);
  }
}
