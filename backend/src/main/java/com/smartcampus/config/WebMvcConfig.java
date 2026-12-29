package com.smartcampus.config;

import com.smartcampus.security.ActiveUserInterceptor;
import java.io.IOException;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

@Configuration
@RequiredArgsConstructor
public class WebMvcConfig implements WebMvcConfigurer {

    /** Build Angular copié dans le jar par le Dockerfile racine (absent en développement). */
    private static final String STATIC = "classpath:/static/";

    private final ActiveUserInterceptor activeUserInterceptor;

    @Override
    public void addInterceptors(@NonNull InterceptorRegistry registry) {
        registry.addInterceptor(activeUserInterceptor)
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/public/**");
    }

    /**
     * Frontend Angular servi par l'API (un seul service Render).
     * Les fichiers générés portent une empreinte dans leur nom : cache d'un an.
     * Toute autre URL sans extension (ex. /app/mes-notes) renvoie index.html, jamais mis en cache,
     * pour que le routeur Angular prenne le relais. Les chemins /api et /actuator ne sont jamais concernés.
     */
    @Override
    public void addResourceHandlers(@NonNull ResourceHandlerRegistry registry) {
        CacheControl immutable = CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable();
        registry.addResourceHandler("/*.js", "/*.css")
                .addResourceLocations(STATIC)
                .setCacheControl(immutable);
        registry.addResourceHandler("/media/**")
                .addResourceLocations(STATIC + "media/")
                .setCacheControl(immutable);
        registry.addResourceHandler("/**")
                .addResourceLocations(STATIC)
                .setCacheControl(CacheControl.noStore())
                .resourceChain(false)
                .addResolver(new SpaFallbackResolver());
    }

    /** Sert le fichier demandé s'il existe, sinon index.html pour les routes de la SPA. */
    static final class SpaFallbackResolver extends PathResourceResolver {

        @Override
        protected Resource getResource(@NonNull String resourcePath, @NonNull Resource location) throws IOException {
            if (resourcePath.startsWith("api/") || resourcePath.startsWith("actuator")) {
                return null;
            }
            if (!resourcePath.isEmpty() && !resourcePath.endsWith("/")) {
                Resource requested = location.createRelative(resourcePath);
                if (requested.exists() && requested.isReadable()) {
                    return requested;
                }
                // Fichier manquant (ex. /logo.png) : vraie 404, pas la page d'accueil.
                String lastSegment = resourcePath.substring(resourcePath.lastIndexOf('/') + 1);
                if (lastSegment.contains(".")) {
                    return null;
                }
            }
            Resource index = location.createRelative("index.html");
            return index.exists() && index.isReadable() ? index : null;
        }
    }
}
