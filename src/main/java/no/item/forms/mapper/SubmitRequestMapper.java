package no.item.forms.mapper;

import com.enonic.xp.portal.PortalRequest;
import com.enonic.xp.script.serializer.MapGenerator;
import com.enonic.xp.script.serializer.MapSerializable;

import java.util.Locale;
import java.util.Map;

/**
 * The request given to an integration's `post`: the request the form was submitted in, with the
 * form's values as its params, and a `form` object with the submission (see FormSubmitRequest in
 * packages/lib-forms).
 */
public final class SubmitRequestMapper implements MapSerializable {
  private final PortalRequestMapper request;

  private final Map<String, ?> form;

  public SubmitRequestMapper(final PortalRequest request, final Locale locale, final Map<String, ?> params, final Map<String, ?> form) {
    this.request = new PortalRequestMapper(request, locale, params);
    this.form = form;
  }

  @Override
  public void serialize(final MapGenerator gen) {
    this.request.serialize(gen);
    MapMapper.serializeMap(gen, "form", this.form);
  }
}
