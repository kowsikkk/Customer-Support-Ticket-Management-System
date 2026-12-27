package org.example.customersupportchat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.customersupportchat.config.AdminInitializer;
import org.example.customersupportchat.entity.CategoryEntity;
import org.example.customersupportchat.entity.KbArticlesEntity;
import org.example.customersupportchat.entity.PriorityEntity;
import org.example.customersupportchat.entity.UsersEntity;
import org.example.customersupportchat.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SecurityAndWorkflowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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

    @Autowired
    private AdminInitializer adminInitializer;

    private String adminToken;
    private Long categoryId;
    private Long priorityId;

    @BeforeEach
    void setUp() throws Exception {
        responsesRepository.deleteAll();
        attachmentsRepository.deleteAll();
        ticketsRepository.deleteAll();
        kbArticlesRepository.deleteAll();
        categoryRepository.deleteAll();
        priorityRepository.deleteAll();
        usersRepository.deleteAll();

        // Provision initial admin via AdminInitializer (idempotent)
        adminInitializer.run(new DefaultApplicationArguments());
        adminToken = loginAndGetToken("bootstrap-admin@example.test", "Bootstrap#TestPass99");

        CategoryEntity cat = new CategoryEntity();
        cat.setName("Technical Support");
        categoryId = categoryRepository.save(cat).getId();

        PriorityEntity pri = new PriorityEntity();
        pri.setName("Medium");
        priorityId = priorityRepository.save(pri).getId();
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("email", email, "password", password));
        MvcResult result = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    private JsonNode registerCustomer(String name, String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "name", name,
                "email", email,
                "password", password
        ));
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(content().string(not(containsString("passwordHash"))))
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode createUserAsAdmin(String name, String email, String password, String role) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "name", name,
                "email", email,
                "password", password,
                "role", role
        ));
        MvcResult result = mockMvc.perform(post("/api/users/insertUsersdata")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value(role))
                .andExpect(content().string(not(containsString("passwordHash"))))
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    @Test
    void healthEndpointIsPublicAndMinimal() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"status\":\"UP\"}", true));
    }

    @Test
    void adminProvisioningIsIdempotent() throws Exception {
        long countBefore = usersRepository.count();
        adminInitializer.run(new DefaultApplicationArguments());
        assertEquals(countBefore, usersRepository.count());
        assertTrue(usersRepository.findByEmail("bootstrap-admin@example.test")
                .map(u -> u.getRole() == UsersEntity.Role.ADMIN)
                .orElse(false));
    }

    @Test
    void publicRegistrationAllowsOnlyCustomerAndRejectsPrivilegedRoles() throws Exception {
        // Admin registration rejected
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Bad Admin",
                                "email", "bad-admin@example.test",
                                "password", "StrongPass#1",
                                "role", "ADMIN"))))
                .andExpect(status().isBadRequest());

        // Agent registration rejected
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Bad Agent",
                                "email", "bad-agent@example.test",
                                "password", "StrongPass#1",
                                "role", "AGENT"))))
                .andExpect(status().isBadRequest());

        // Customer registration succeeds
        registerCustomer("Alice Customer", "alice@example.test", "StrongPass#1");

        // Duplicate registration returns 409
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Alice Dup",
                                "email", "alice@example.test",
                                "password", "StrongPass#1"))))
                .andExpect(status().isConflict());

        // Login with valid credentials succeeds; invalid returns 401
        loginAndGetToken("alice@example.test", "StrongPass#1");
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "alice@example.test",
                                "password", "WrongPassword"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void roleBasedPermissionsAndNoPasswordHashExposure() throws Exception {
        JsonNode customer = registerCustomer("Bob", "bob@example.test", "StrongPass#1");
        String customerToken = customer.get("token").asText();

        createUserAsAdmin("Agent One", "agent1@example.test", "AgentPass#1", "AGENT");
        String agentToken = loginAndGetToken("agent1@example.test", "AgentPass#1");

        // Admin user listing never exposes passwordHash
        mockMvc.perform(get("/api/users/fetchUsersdetails")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("passwordHash"))));

        // Admin getUserById works
        mockMvc.perform(get("/api/users/" + customer.get("id").asLong())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("passwordHash"))));

        // Agent and Customer blocked from user management
        mockMvc.perform(get("/api/users/fetchUsersdetails")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/users/insertUsersdata")
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sneaky", "email", "sneaky@example.test",
                                "password", "StrongPass#1", "role", "ADMIN"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/users/fetchUsersdetails")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // Standalone CRUD endpoints restricted to ADMIN
        mockMvc.perform(get("/api/category/fetchKbCategorydetails")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/priority/fetchPrioritydetails")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/responses/fetchResponsesdetails")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/attachments/fetchKbAttachmentsdetails")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // KB write restricted to ADMIN; read open to all authenticated roles
        MvcResult createdArticle = mockMvc.perform(post("/api/kbArticles/insertKbArticlesdata")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Reset Password", "content", "Initial content"))))
                .andExpect(status().isOk())
                .andReturn();
        Long articleId = objectMapper.readTree(createdArticle.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/kbArticles/" + articleId)
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Reset Password"));

        mockMvc.perform(post("/api/kbArticles/insertKbArticlesdata")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "Hack", "content", "No"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/kbArticles/updateKbArticlesdata/" + articleId)
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "Hack", "content", "No"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/kbArticles/deleteKbArticlesdata/" + articleId)
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());

        // Updates modify existing records instead of inserting duplicates
        long articleCount = kbArticlesRepository.count();
        mockMvc.perform(put("/api/kbArticles/updateKbArticlesdata/" + articleId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Reset Password Updated", "content", "Updated content"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(articleId))
                .andExpect(jsonPath("$.title").value("Reset Password Updated"));
        assertEquals(articleCount, kbArticlesRepository.count());

        long catCount = categoryRepository.count();
        mockMvc.perform(put("/api/category/updateKbCategorydata/" + categoryId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Tech Support Updated"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(categoryId));
        assertEquals(catCount, categoryRepository.count());

        long priCount = priorityRepository.count();
        mockMvc.perform(put("/api/priority/updatePrioritydata/" + priorityId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Medium Updated"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(priorityId));
        assertEquals(priCount, priorityRepository.count());
    }

    @Test
    void fullTicketWorkflowEnforcesOwnershipPreservesResponsesAndDeletesSafely() throws Exception {
        String custAToken = registerCustomer("Alice", "alice@example.test", "Pass#1234").get("token").asText();
        String custBToken = registerCustomer("Bob", "bob@example.test", "Pass#1234").get("token").asText();
        JsonNode agentA = createUserAsAdmin("Agent A", "agenta@example.test", "Pass#1234", "AGENT");
        String agentAToken = loginAndGetToken("agenta@example.test", "Pass#1234");
        createUserAsAdmin("Agent B", "agentb@example.test", "Pass#1234", "AGENT");
        String agentBToken = loginAndGetToken("agentb@example.test", "Pass#1234");

        // Customer A creates a ticket
        MvcResult createRes = mockMvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + custAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Cannot login",
                                "description", "Seeing 401 error",
                                "categoryId", categoryId,
                                "priorityId", priorityId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("New"))
                .andExpect(content().string(not(containsString("passwordHash"))))
                .andReturn();
        Long ticketId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        // Customer B cannot view, reply to, or update Customer A's ticket
        mockMvc.perform(get("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + custBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/tickets/" + ticketId + "/responses")
                        .header("Authorization", "Bearer " + custBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("responseText", "Intrusion"))))
                .andExpect(status().isForbidden());

        // Agent A assigns ticket to self
        mockMvc.perform(put("/api/tickets/" + ticketId + "/assign")
                        .header("Authorization", "Bearer " + agentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("assignedAgentId", agentA.get("id").asLong()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("In Progress"))
                .andExpect(content().string(not(containsString("passwordHash"))));

        // Agent B cannot view, reply to, unassign, or update Agent A's ticket
        mockMvc.perform(get("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + agentBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/tickets/updateTicketAssign/" + ticketId + "/unassign")
                        .header("Authorization", "Bearer " + agentBToken))
                .andExpect(status().isForbidden());

        // Customer A and Agent A add responses
        mockMvc.perform(post("/api/tickets/" + ticketId + "/responses")
                        .header("Authorization", "Bearer " + custAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("responseText", "More details here"))))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("passwordHash"))));
        mockMvc.perform(post("/api/tickets/" + ticketId + "/responses")
                        .header("Authorization", "Bearer " + agentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("responseText", "Working on it"))))
                .andExpect(status().isOk());

        // Agent A unassigns ticket -> responses MUST be preserved!
        mockMvc.perform(put("/api/tickets/updateTicketAssign/" + ticketId + "/unassign")
                        .header("Authorization", "Bearer " + agentAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("New"));

        mockMvc.perform(get("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.responses.length()").value(2))
                .andExpect(content().string(not(containsString("passwordHash"))));

        // Re-assign and resolve -> sets resolvedAt
        mockMvc.perform(put("/api/tickets/" + ticketId + "/assign")
                        .header("Authorization", "Bearer " + agentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("assignedAgentId", agentA.get("id").asLong()))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/tickets/" + ticketId + "/status")
                        .header("Authorization", "Bearer " + agentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "Resolved"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Resolved"));
        assertNotNull(ticketsRepository.findById(ticketId).orElseThrow().getResolvedAt());

        // Resolution time report succeeds using resolvedAt
        mockMvc.perform(get("/api/reports/resolution-time")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resolvedTicketsCount").value(1))
                .andExpect(jsonPath("$.ticketsWithResolutionTimestamp").value(1));

        // Customer B cannot reopen Customer A's ticket
        mockMvc.perform(put("/api/tickets/" + ticketId + "/status")
                        .header("Authorization", "Bearer " + custBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "In Progress"))))
                .andExpect(status().isForbidden());

        // Customer A reopens own resolved ticket -> clears resolvedAt
        mockMvc.perform(put("/api/tickets/" + ticketId + "/status")
                        .header("Authorization", "Bearer " + custAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "In Progress"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("In Progress"));
        assertNull(ticketsRepository.findById(ticketId).orElseThrow().getResolvedAt());

        // Agent cannot close ticket; Admin can close and safely delete ticket with responses
        mockMvc.perform(put("/api/tickets/" + ticketId + "/status")
                        .header("Authorization", "Bearer " + agentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "Closed"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/tickets/" + ticketId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "Closed"))))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + agentAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        assertTrue(ticketsRepository.findById(ticketId).isEmpty());
        assertEquals(0, responsesRepository.count());
    }

    @Test
    void corsAllowsConfiguredOriginOnly() throws Exception {
        for (String origin : new String[]{
                "https://customer-support-kk.vercel.app",
                "http://localhost:3000",
                "http://127.0.0.1:3000"
        }) {
            mockMvc.perform(options("/auth/login")
                            .header("Origin", origin)
                            .header("Access-Control-Request-Method", "POST"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin))
                    .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
        }

        for (String untrustedOrigin : new String[]{
                "https://customer-support-frontend-psi.vercel.app",
                "https://evil.example.test"
        }) {
            mockMvc.perform(options("/auth/login")
                            .header("Origin", untrustedOrigin)
                            .header("Access-Control-Request-Method", "POST"))
                    .andExpect(status().isForbidden())
                    .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        }
    }
}
