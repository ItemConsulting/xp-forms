package no.item.forms.mapper;

import com.enonic.xp.portal.PortalRequest;
import com.enonic.xp.script.serializer.MapGenerator;
import com.enonic.xp.script.serializer.MapSerializable;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.function.Function;

public final class PortalRequestMapper
    implements MapSerializable
{
    private final PortalRequest request;

    private final Map<String, String> headers;

    private final List<String> locales;

    private final Map<String, ?> params;

    /**
     * With a locale, the request is given as one that accepts only that language: its
     * Accept-Language header and its locales name only that language. The headers are copied for
     * it, since a copy of a request shares them with the request it was copied from.
     */
    public PortalRequestMapper( final PortalRequest request, final Locale locale )
    {
        this( request, locale, null );
    }

    /**
     * With params, the request is given with those params in place of its own, and without its body
     * and content type, which for a form post are its own params as a string. They are replaced here
     * rather than on the request, since a copy of a request shares its params with the request it was
     * copied from. Each value is a string or a list of strings.
     */
    public PortalRequestMapper( final PortalRequest request, final Locale locale, final Map<String, ?> params )
    {
        this.request = request;
        this.params = params;

        if ( locale == null )
        {
            this.headers = request.getHeaders();
            this.locales = toLanguageTags( request.getLocales() );
        }
        else
        {
            this.headers = new TreeMap<>( String.CASE_INSENSITIVE_ORDER );
            this.headers.putAll( request.getHeaders() );
            this.headers.put( "Accept-Language", locale.toLanguageTag() );
            this.locales = List.of( locale.toLanguageTag() );
        }
    }

    @Override
    public void serialize( final MapGenerator gen )
    {
        gen.value( "method", this.request.getMethod() );
        gen.value( "scheme", this.request.getScheme() );
        gen.value( "host", this.request.getHost() );
        gen.value( "port", this.request.getPort() );
        gen.value( "path", this.request.getPath() );
        gen.value( "rawPath", this.request.getRawPath() );
        gen.value( "url", this.request.getUrl() );
        gen.value( "remoteAddress", this.request.getRemoteAddress() );
        gen.value( "mode", Objects.toString( this.request.getMode(), null ) );
        gen.value( "webSocket", this.request.isWebSocket() );

        if ( this.request.isValidTicket() != null )
        {
            gen.value( "validTicket", this.request.isValidTicket() );
        }

        if ( this.request.getRepositoryId() != null )
        {
            gen.value( "repositoryId", this.request.getRepositoryId().toString() );
        }

        if ( this.request.getBranch() != null )
        {
            gen.value( "branch", this.request.getBranch().getValue() );
        }

        if ( this.request.getContextPath() != null )
        {
            gen.value( "contextPath", this.request.getContextPath() );
        }

        serializeBodyAndParams( gen );
        gen.value( "headers", this.headers );
        gen.value( "getHeader", (Function<String, String>) this.headers::get );
        gen.value( "cookies", this.request.getCookies() );
        serializeLocales( gen );
    }

    /** The languages the request accepts, as language tags, which `Request.locales` declares */
    private void serializeLocales( final MapGenerator gen )
    {
        gen.array( "locales" );
        this.locales.forEach( gen::value );
        gen.end();
    }

    // A request that was not received over HTTP, such as the empty one used without a current request, has none
    private static List<String> toLanguageTags( final List<Locale> locales )
    {
        return locales == null ? List.of() : locales.stream().map( Locale::toLanguageTag ).toList();
    }

    private void serializeBodyAndParams( final MapGenerator gen )
    {
        if ( this.params != null )
        {
            MapMapper.serializeMap( gen, "params", this.params );
            return;
        }

        if ( this.request.getContentType() != null )
        {
            gen.value( "contentType", this.request.getContentType() );
            gen.value( "body", this.request.getBodyAsString() );
        }

        MapperHelper.serializeMultimap( "params", gen, this.request.getParams().asMap() );
    }
}
