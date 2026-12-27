package org.example.customersupportchat;

import org.example.customersupportchat.controller.HealthController;
import org.example.customersupportchat.service.DatabaseReadinessService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;
import java.lang.reflect.Proxy;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class HealthAndReadinessTests {

    private static final String EXPECTED_SERVICE = "CustomerSupportTicketManagementSystem";

    @Autowired
    private MockMvc mockMvc;

    @FunctionalInterface
    private interface ConnectionSupplier {
        Connection get() throws SQLException;
    }

    private DataSource dataSourceOf(ConnectionSupplier supplier) {
        return (DataSource) Proxy.newProxyInstance(
                DataSource.class.getClassLoader(),
                new Class<?>[]{DataSource.class},
                (proxy, method, args) -> {
                    if ("getConnection".equals(method.getName())) {
                        return supplier.get();
                    }
                    if ("unwrap".equals(method.getName())) {
                        return null;
                    }
                    if ("isWrapperFor".equals(method.getName())) {
                        return false;
                    }
                    return defaultValue(method.getReturnType());
                }
        );
    }

    private Object defaultValue(Class<?> returnType) {
        if (returnType == boolean.class) return false;
        if (returnType == int.class) return 0;
        if (returnType == long.class) return 0L;
        return null;
    }

    @Test
    void livenessEndpointIsPublicEvenWithInvalidBearerToken() throws Exception {
        mockMvc.perform(get("/health")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(content().json("{\"status\":\"UP\"}", true));
    }

    @Test
    void readinessEndpointReturnsUpWhenDatabaseAvailable() throws Exception {
        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value(EXPECTED_SERVICE))
                .andExpect(jsonPath("$.database").value("UP"));
    }

    @Test
    void readinessEndpointIgnoresInvalidBearerToken() throws Exception {
        mockMvc.perform(get("/health/ready")
                        .header("Authorization", "Bearer expired.or.invalid.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));
    }

    @Test
    void readinessEndpointReturns503WithoutLeakingSensitiveDetailsWhenDbDown() {
        DataSource failingDataSource = dataSourceOf(() -> {
            throw new SQLException("Access denied for jdbc:mysql://secret-host:4000/db user=secret");
        });

        DatabaseReadinessService service = new DatabaseReadinessService(
                failingDataSource, 5000, 2000, 1500, 1, EXPECTED_SERVICE);
        try {
            HealthController controller = new HealthController(service);
            ResponseEntity<Map<String, String>> response = controller.readiness();

            assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
            assertNotNull(response.getBody());
            assertEquals("DOWN", response.getBody().get("status"));
            assertEquals(EXPECTED_SERVICE, response.getBody().get("service"));
            assertEquals("DOWN", response.getBody().get("database"));
            assertEquals(3, response.getBody().size());

            String serialized = response.getBody().toString();
            assertFalse(serialized.contains("secret-host"));
            assertFalse(serialized.contains("jdbc:"));
            assertFalse(serialized.contains("Access denied"));
        } finally {
            service.shutdown();
        }
    }

    @Test
    void readinessProbeEnforcesBoundedTimeoutAndClosesResources() {
        CountDownLatch releaseLatch = new CountDownLatch(1);
        DataSource slowDataSource = dataSourceOf(() -> {
            try {
                releaseLatch.await(3, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            throw new SQLException("Simulated slow connection");
        });

        DatabaseReadinessService service = new DatabaseReadinessService(
                slowDataSource, 5000, 0, 250, 1, EXPECTED_SERVICE);
        try {
            long start = System.currentTimeMillis();
            boolean ready = service.isDatabaseReady();
            long elapsed = System.currentTimeMillis() - start;

            assertFalse(ready);
            assertTrue(elapsed < 1500, "Readiness probe should time out promptly, took " + elapsed + "ms");
        } finally {
            releaseLatch.countDown();
            service.shutdown();
        }
    }

    @Test
    void readinessCachesResultAndCoalescesConcurrentProbes() throws Exception {
        AtomicInteger getConnectionCalls = new AtomicInteger(0);
        AtomicInteger queryTimeoutCalls = new AtomicInteger(0);
        AtomicInteger resultSetCloses = new AtomicInteger(0);
        AtomicInteger statementCloses = new AtomicInteger(0);
        AtomicInteger connectionCloses = new AtomicInteger(0);

        CountDownLatch probeStarted = new CountDownLatch(1);
        CountDownLatch allowFinish = new CountDownLatch(1);

        ResultSet stubResultSet = (ResultSet) Proxy.newProxyInstance(
                ResultSet.class.getClassLoader(),
                new Class<?>[]{ResultSet.class},
                (proxy, method, args) -> {
                    if ("next".equals(method.getName())) return true;
                    if ("close".equals(method.getName())) {
                        resultSetCloses.incrementAndGet();
                        return null;
                    }
                    return defaultValue(method.getReturnType());
                }
        );

        PreparedStatement stubStatement = (PreparedStatement) Proxy.newProxyInstance(
                PreparedStatement.class.getClassLoader(),
                new Class<?>[]{PreparedStatement.class},
                (proxy, method, args) -> {
                    if ("setQueryTimeout".equals(method.getName())) {
                        queryTimeoutCalls.incrementAndGet();
                        return null;
                    }
                    if ("executeQuery".equals(method.getName())) {
                        return stubResultSet;
                    }
                    if ("close".equals(method.getName())) {
                        statementCloses.incrementAndGet();
                        return null;
                    }
                    return defaultValue(method.getReturnType());
                }
        );

        Connection stubConnection = (Connection) Proxy.newProxyInstance(
                Connection.class.getClassLoader(),
                new Class<?>[]{Connection.class},
                (proxy, method, args) -> {
                    if ("prepareStatement".equals(method.getName())) {
                        return stubStatement;
                    }
                    if ("close".equals(method.getName())) {
                        connectionCloses.incrementAndGet();
                        return null;
                    }
                    return defaultValue(method.getReturnType());
                }
        );

        DataSource stubDataSource = dataSourceOf(() -> {
            getConnectionCalls.incrementAndGet();
            probeStarted.countDown();
            try {
                allowFinish.await(2, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return stubConnection;
        });

        DatabaseReadinessService service = new DatabaseReadinessService(
                stubDataSource, 5000, 2000, 2000, 1, EXPECTED_SERVICE);
        ExecutorService callers = Executors.newFixedThreadPool(4);
        try {
            Future<Boolean> f1 = callers.submit(service::isDatabaseReady);
            assertTrue(probeStarted.await(1, TimeUnit.SECONDS));
            Future<Boolean> f2 = callers.submit(service::isDatabaseReady);
            Future<Boolean> f3 = callers.submit(service::isDatabaseReady);

            allowFinish.countDown();

            assertTrue(f1.get(2, TimeUnit.SECONDS));
            assertTrue(f2.get(2, TimeUnit.SECONDS));
            assertTrue(f3.get(2, TimeUnit.SECONDS));

            // Subsequent call within cache TTL reuses cached result
            assertTrue(service.isDatabaseReady());

            assertEquals(1, getConnectionCalls.get(), "Concurrent and cached calls must share one DB probe");
            assertEquals(1, queryTimeoutCalls.get());
            assertEquals(1, resultSetCloses.get());
            assertEquals(1, statementCloses.get());
            assertEquals(1, connectionCloses.get());
        } finally {
            allowFinish.countDown();
            callers.shutdownNow();
            service.shutdown();
        }
    }

    @Test
    void corsAllowsConfiguredOriginOnHealthAndReadinessEndpoints() throws Exception {
        for (String origin : new String[]{
                "https://customer-support-kk.vercel.app",
                "http://localhost:3000",
                "http://127.0.0.1:3000"
        }) {
            mockMvc.perform(get("/health")
                            .header("Origin", origin))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));

            mockMvc.perform(get("/health/ready")
                            .header("Origin", origin))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));

            mockMvc.perform(options("/health/ready")
                            .header("Origin", origin)
                            .header("Access-Control-Request-Method", "GET"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));
        }

        for (String untrustedOrigin : new String[]{
                "https://customer-support-frontend-psi.vercel.app",
                "https://evil.example.test"
        }) {
            mockMvc.perform(get("/health/ready")
                            .header("Origin", untrustedOrigin))
                    .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        }
    }

    @Test
    void protectedEndpointsRemainRestrictedAfterReadinessChanges() throws Exception {
        mockMvc.perform(get("/api/users/fetchUsersdetails"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/tickets/fetchTicketsdetails"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/health"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/health/ready"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("password"))));
    }
}
