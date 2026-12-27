package org.example.customersupportchat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.customersupportchat.config.AdminInitializer;
import org.example.customersupportchat.config.SecurityConfig;
import org.example.customersupportchat.repository.AttachmentsRepository;
import org.example.customersupportchat.repository.CategoryRepository;
import org.example.customersupportchat.repository.KbArticlesRepository;
import org.example.customersupportchat.repository.PriorityRepository;
import org.example.customersupportchat.repository.ResponsesRepository;
import org.example.customersupportchat.repository.TicketsRepository;
import org.example.customersupportchat.repository.UsersRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class CorsAndRootSecurityTests {

    private static final String PRODUCTION_FRONTEND = "https://customer-support-kk.vercel.app";
    private static final String OLD_FRONTEND = "https://customer-support-frontend-psi.vercel.app";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AdminInitializer adminInitializer;

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private TicketsRepository ticketsRepository;

    @Autowired
    private ResponsesRepository responsesRepository;

    @Autowired
    private AttachmentsRepository attachmentsRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PriorityRepository priorityRepository;

    @Autowired
    private KbArticlesRepository kbArticlesRepository;

    @Test
    void defaultAllowedOriginsMatchContract() {
        List<String> origins = SecurityConfig.parseAllowedOrigins(SecurityConfig.DEFAULT_ALLOWED_ORIGINS);
        assertEquals(List.of(
                PRODUCTION_FRONTEND,
                "http://localhost:3000",
                "http://127.0.0.1:3000"
        ), origins);
    }

    @Test
    void parseAllowedOriginsNormalizesWhitespaceTrailingSlashesAndDuplicates() {
        String raw = "  https://customer-support-kk.vercel.app/ , , http://localhost:3000/// , / , "
                + "https://customer-support-kk.vercel.app  , http://127.0.0.1:3000/ ";
        List<String> origins = SecurityConfig.parseAllowedOrigins(raw);
        assertEquals(List.of(
                PRODUCTION_FRONTEND,
                "http://localhost:3000",
                "http://127.0.0.1:3000"
        ), origins);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "",
            "   ",
            ", ,",
            "///",
            "  /  ,  //  "
    })
    void parseAllowedOriginsRejectsEmptyValues(String raw) {
        assertThrows(IllegalStateException.class, () -> SecurityConfig.parseAllowedOrigins(raw));
    }

    @Test
    void parseAllowedOriginsRejectsNull() {
        assertThrows(IllegalStateException.class, () -> SecurityConfig.parseAllowedOrigins(null));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "*",
            " * ",
            "https://*.vercel.app",
            "https://customer-support-*.vercel.app",
            "https://customer-support-kk.vercel.app/*",
            "https://customer-support-kk.vercel.app, *"
    })
    void parseAllowedOriginsRejectsWildcardOrigins(String raw) {
        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> SecurityConfig.parseAllowedOrigins(raw)
        );
        assertTrue(ex.getMessage().toLowerCase().contains("wildcard"));
    }

    @Test
    void corsConfigurationUsesExplicitOriginsAndRejectsWildcardPatterns() {
        SecurityConfig config = new SecurityConfig(
                null,
                null,
                "  https://custom-frontend.example.com/ , http://localhost:3000/ "
        );
        CorsConfigurationSource source = config.corsConfigurationSource();
        CorsConfiguration cors = source.getCorsConfiguration(new MockHttpServletRequest("GET", "/api/tickets/my"));

        assertNotNull(cors);
        assertEquals(List.of("https://custom-frontend.example.com", "http://localhost:3000"), cors.getAllowedOrigins());
        assertNull(cors.getAllowedOriginPatterns());
        assertEquals(Boolean.TRUE, cors.getAllowCredentials());
        assertEquals(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"), cors.getAllowedMethods());
        assertEquals(List.of("Authorization", "Content-Type", "Accept"), cors.getAllowedHeaders());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            PRODUCTION_FRONTEND,
            "http://localhost:3000",
            "http://127.0.0.1:3000"
    })
    void trustedOriginsAreAllowedOnPreflightAndHealthEndpoints(String origin) throws Exception {
        mockMvc.perform(options("/api/tickets/my")
                        .header("Origin", origin)
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization, Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", origin))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(options("/auth/login")
                        .header("Origin", origin)
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", origin))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(get("/health").header("Origin", origin))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", origin))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(get("/health/ready").header("Origin", origin))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", origin))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            OLD_FRONTEND,
            "https://evil.example.test",
            "http://localhost:3001",
            "https://customer-support-kk.vercel.app.evil.com",
            "http://customer-support-kk.vercel.app"
    })
    void oldAndUntrustedOriginsAreRejectedOnPreflightAndRequests(String origin) throws Exception {
        mockMvc.perform(options("/api/tickets/my")
                        .header("Origin", origin)
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        mockMvc.perform(options("/auth/login")
                        .header("Origin", origin)
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        mockMvc.perform(get("/health").header("Origin", origin))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        mockMvc.perform(get("/health/ready").header("Origin", origin))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        mockMvc.perform(get("/").header("Origin", origin))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void backendRootReturnsNotFoundWithoutWeakeningAuthRules() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Resource not found"));

        mockMvc.perform(get("/")
                        .header("Origin", PRODUCTION_FRONTEND))
                .andExpect(status().isNotFound())
                .andExpect(header().string("Access-Control-Allow-Origin", PRODUCTION_FRONTEND))
                .andExpect(jsonPath("$.message").value("Resource not found"));

        mockMvc.perform(get("/")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Resource not found"));

        mockMvc.perform(post("/"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/nonexistent"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/tickets/my"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/reports/status-breakdown"))
                .andExpect(status().isForbidden());
    }

    @Test
    void healthEndpointsRemainPublicAndRoleAuthorizationRemainsEnforced() throws Exception {
        responsesRepository.deleteAll();
        attachmentsRepository.deleteAll();
        ticketsRepository.deleteAll();
        kbArticlesRepository.deleteAll();
        categoryRepository.deleteAll();
        priorityRepository.deleteAll();
        usersRepository.deleteAll();

        adminInitializer.run(new DefaultApplicationArguments());

        // Public health endpoints
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"status\":\"UP\"}", true));

        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));

        // Authenticate Admin, Customer, Agent
        String adminToken = login("bootstrap-admin@example.test", "Bootstrap#TestPass99");
        String customerToken = registerCustomer("Carol", "carol@example.test", "StrongPass#1");
        createUserAsAdmin(adminToken, "Agent Z", "agentz@example.test", "StrongPass#1", "AGENT");
        String agentToken = login("agentz@example.test", "StrongPass#1");

        // Authenticated GET / also returns 404
        mockMvc.perform(get("/").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());

        // Admin allowed on admin endpoints
        mockMvc.perform(get("/api/users/fetchUsersdetails")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/reports/status-breakdown")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // Agent allowed on ticket queue, forbidden on admin/customer-only endpoints
        mockMvc.perform(get("/api/tickets/fetchTicketsdetails")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/users/fetchUsersdetails")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/tickets/my")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());

        // Customer allowed on own tickets, forbidden on admin/agent endpoints
        mockMvc.perform(get("/api/tickets/my")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/tickets/fetchTicketsdetails")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reports/status-breakdown")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    private String registerCustomer(String name, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    private void createUserAsAdmin(String adminToken, String name, String email, String password, String role) throws Exception {
        mockMvc.perform(post("/api/users/insertUsersdata")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "email", email,
                                "password", password,
                                "role", role
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value(role));
    }
}
