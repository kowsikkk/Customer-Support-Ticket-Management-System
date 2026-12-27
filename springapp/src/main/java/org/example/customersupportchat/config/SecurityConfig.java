package org.example.customersupportchat.config;

import org.example.customersupportchat.service.UsersService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Configuration
public class SecurityConfig {

    public static final String DEFAULT_ALLOWED_ORIGINS =
            "https://customer-support-kk.vercel.app,http://localhost:3000,http://127.0.0.1:3000";

    private final JwtAuthFilter jwtAuthFilter;
    private final UsersService userDetailsService;
    private final String allowedOrigins;

    public SecurityConfig(
            JwtAuthFilter jwtAuthFilter,
            UsersService userDetailsService,
            @Value("${app.cors.allowed-origins:" + DEFAULT_ALLOWED_ORIGINS + "}") String allowedOrigins) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.userDetailsService = userDetailsService;
        this.allowedOrigins = allowedOrigins;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/", "/health", "/health/ready").permitAll()
                        .requestMatchers("/auth/**").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Tickets
                        .requestMatchers(HttpMethod.GET, "/api/tickets/my").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.POST, "/api/tickets").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/api/tickets/fetchTicketsdetails").hasAnyRole("ADMIN", "AGENT")
                        .requestMatchers(HttpMethod.DELETE, "/api/tickets/**").hasRole("ADMIN")
                        .requestMatchers("/api/tickets/**").hasAnyRole("ADMIN", "AGENT", "CUSTOMER")

                        // Config (read for all authenticated roles, write for Admin only)
                        .requestMatchers(HttpMethod.GET, "/api/config/**").hasAnyRole("ADMIN", "AGENT", "CUSTOMER")
                        .requestMatchers(HttpMethod.POST, "/api/config/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/config/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/config/**").hasRole("ADMIN")

                        // Knowledge Base (read for all authenticated roles, write for Admin only)
                        .requestMatchers(HttpMethod.GET, "/api/kbArticles/**").hasAnyRole("ADMIN", "AGENT", "CUSTOMER")
                        .requestMatchers(HttpMethod.POST, "/api/kbArticles/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/kbArticles/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/kbArticles/**").hasRole("ADMIN")

                        // User management, reports, and standalone CRUD endpoints (Admin only)
                        .requestMatchers("/api/users/**").hasRole("ADMIN")
                        .requestMatchers("/api/reports/**").hasRole("ADMIN")
                        .requestMatchers("/api/category/**").hasRole("ADMIN")
                        .requestMatchers("/api/priority/**").hasRole("ADMIN")
                        .requestMatchers("/api/responses/**").hasRole("ADMIN")
                        .requestMatchers("/api/attachments/**").hasRole("ADMIN")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    public static List<String> parseAllowedOrigins(String rawAllowedOrigins) {
        String sourceValue = rawAllowedOrigins == null ? "" : rawAllowedOrigins;
        List<String> origins = Arrays.stream(sourceValue.split(","))
                .map(String::trim)
                .map(origin -> origin.replaceAll("/+$", ""))
                .filter(origin -> !origin.isEmpty())
                .distinct()
                .collect(Collectors.toList());

        if (origins.isEmpty()) {
            throw new IllegalStateException("FRONTEND_URL / app.cors.allowed-origins must specify at least one origin.");
        }
        if (origins.stream().anyMatch(origin -> origin.contains("*"))) {
            throw new IllegalStateException("Wildcard CORS origins are not allowed. Specify explicit origin URLs.");
        }
        return origins;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        List<String> origins = parseAllowedOrigins(allowedOrigins);

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "Accept"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
