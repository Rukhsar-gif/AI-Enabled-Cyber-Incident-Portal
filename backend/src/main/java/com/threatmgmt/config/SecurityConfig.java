
package com.threatmgmt.config;

import com.threatmgmt.filter.CorrelationIdFilter;
import com.threatmgmt.security.IncidentPermissionEvaluator;
import com.threatmgmt.security.JwtFilter;
import com.threatmgmt.security.RateLimitFilter;
import com.threatmgmt.service.UserService;

import lombok.RequiredArgsConstructor;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.access.expression.method.DefaultMethodSecurityExpressionHandler;
import org.springframework.security.access.expression.method.MethodSecurityExpressionHandler;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final RateLimitFilter rateLimitFilter;
    private final JwtFilter jwtFilter;
    private final CorrelationIdFilter correlationIdFilter;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final CorsConfigurationSource corsConfigurationSource;
    private final IncidentPermissionEvaluator incidentPermissionEvaluator;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
                .csrf(AbstractHttpConfigurer::disable)

                .cors(cors ->
                        cors.configurationSource(corsConfigurationSource)
                )

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(
                                org.springframework.web.cors.CorsUtils::isPreFlightRequest
                        ).permitAll()

                        .requestMatchers("/api/v1/auth/**").permitAll()

                        .requestMatchers(
                                "/api/v1/health",
                                "/api/v1/health/",
                                "/api/v1/health/readiness"
                        ).permitAll()

                        .requestMatchers(
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/v3/api-docs/**"
                        ).permitAll()

                        .requestMatchers("/ws-soc/**").permitAll()

                        // GET: authenticated users
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/incidents/**"
                        ).authenticated()

                        // POST: any authenticated account may report an incident
                        // (fine-grained rules are enforced by @PreAuthorize).
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/v1/incidents/**"
                        ).hasAnyRole(
                                "USER",
                                "ANALYST",
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        // Incident categories: everyone signed in can read the list,
                        // only administrators can create/update/delete.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/categories/**"
                        ).authenticated()

                        .requestMatchers("/api/v1/categories/**")
                        .hasAnyRole("ADMIN", "SUPER_ADMIN")

                        // Status updates
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/v1/incidents/*/status"
                        ).hasAnyRole(
                                "ANALYST",
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        // AI assessment review
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/v1/incidents/*/ai-assessment/review"
                        ).hasAnyRole(
                                "ANALYST",
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        // Checklist updates: analysts and administrators.
                        // The controller's @PreAuthorize and permission
                        // evaluator provide the additional authorization.
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/v1/incidents/*/checklist/*/toggle"
                        ).hasAnyRole(
                                "ANALYST",
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        // All other PATCH operations: administrators only
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/v1/incidents/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        // DELETE: administrators only
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/v1/incidents/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        .requestMatchers("/api/v1/users/**")
                        .hasAnyRole(
                                "ADMIN",
                                "SUPER_ADMIN"
                        )

                        .anyRequest().authenticated()
                )

                .authenticationProvider(authenticationProvider())

                .addFilterBefore(
                        correlationIdFilter,
                        UsernamePasswordAuthenticationFilter.class
                )

                .addFilterBefore(
                        jwtFilter,
                        UsernamePasswordAuthenticationFilter.class
                )

                .addFilterBefore(
                        rateLimitFilter,
                        JwtFilter.class
                );

        return http.build();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider();

        provider.setUserDetailsService(userService);
        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config
    ) throws Exception {

        return config.getAuthenticationManager();
    }

    @Bean
    public MethodSecurityExpressionHandler methodSecurityExpressionHandler() {

        DefaultMethodSecurityExpressionHandler handler =
                new DefaultMethodSecurityExpressionHandler();

        handler.setPermissionEvaluator(incidentPermissionEvaluator);

        return handler;
    }
}
