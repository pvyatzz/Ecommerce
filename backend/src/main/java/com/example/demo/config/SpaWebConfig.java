package com.example.demo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * Serves the bundled Angular build and forwards unknown paths to index.html so
 * client-side routes survive a refresh or a shared deep link.
 *
 * The Angular production build is copied into src/main/resources/static at image
 * build time (see the Dockerfile), which puts the SPA and the API on the same
 * origin -- that is why environment.prod.ts can use a relative "/api".
 */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    private static final String STATIC_ROOT = "classpath:/static/";
    private static final String INDEX = "/static/index.html";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations(STATIC_ROOT)
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        Resource requested = location.createRelative(resourcePath);
                        if (requested.exists() && requested.isReadable()) {
                            return requested;
                        }

                        // Let unmatched API calls 404 as JSON rather than handing
                        // the caller a page of HTML.
                        if (resourcePath.startsWith("api/")) {
                            return null;
                        }

                        // A missing file (bad script/image URL) should also 404 --
                        // only extensionless paths are plausible Angular routes.
                        if (resourcePath.contains(".")) {
                            return null;
                        }

                        return new ClassPathResource(INDEX);
                    }
                });
    }
}
