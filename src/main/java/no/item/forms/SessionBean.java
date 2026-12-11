package no.item.forms;

import com.enonic.xp.portal.PortalRequest;
import com.enonic.xp.portal.PortalRequestAccessor;
import com.enonic.xp.script.bean.BeanContext;
import com.enonic.xp.script.bean.ScriptBean;
import jakarta.servlet.http.HttpSession;

/**
 * The visitor's session, which the saved answers are kept under. XP gives an anonymous visitor no session, so one is
 * created when answers are saved, and Jetty then sets the JSESSIONID cookie on the response.
 */
public class SessionBean implements ScriptBean {
  @Override
  public void initialize(final BeanContext context) {
  }

  /** The id of the current request's session, created first when `create` is true. Null when there is none. */
  public String getSessionId(final boolean create) {
    final PortalRequest request = PortalRequestAccessor.get();

    if (request == null || request.getRawRequest() == null) {
      return null;
    }

    final HttpSession session = request.getRawRequest().getSession(create);

    return session == null ? null : session.getId();
  }
}
