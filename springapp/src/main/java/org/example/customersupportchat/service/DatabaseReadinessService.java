package org.example.customersupportchat.service;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class DatabaseReadinessService {

    private static final Logger logger = LoggerFactory.getLogger(DatabaseReadinessService.class);
    private static final String READINESS_QUERY = "SELECT 1";

    private final DataSource dataSource;
    private final long cacheTtlUpMs;
    private final long cacheTtlDownMs;
    private final long probeTimeoutMs;
    private final int queryTimeoutSeconds;
    private final String serviceName;
    private final ExecutorService probeExecutor;

    private final AtomicReference<CachedStatus> cachedStatus = new AtomicReference<>();
    private final AtomicReference<CompletableFuture<Boolean>> inFlightProbe = new AtomicReference<>();

    public DatabaseReadinessService(
            DataSource dataSource,
            @Value("${app.readiness.cache-ttl-ms:5000}") long cacheTtlUpMs,
            @Value("${app.readiness.cache-ttl-down-ms:2000}") long cacheTtlDownMs,
            @Value("${app.readiness.timeout-ms:3000}") long probeTimeoutMs,
            @Value("${app.readiness.query-timeout-seconds:2}") int queryTimeoutSeconds,
            @Value("${app.readiness.service-name:CustomerSupportTicketManagementSystem}") String serviceName) {
        this.dataSource = dataSource;
        this.cacheTtlUpMs = Math.max(0L, cacheTtlUpMs);
        this.cacheTtlDownMs = Math.max(0L, cacheTtlDownMs);
        this.probeTimeoutMs = Math.max(100L, probeTimeoutMs);
        this.queryTimeoutSeconds = Math.max(1, queryTimeoutSeconds);
        this.serviceName = serviceName;

        ThreadFactory daemonFactory = runnable -> {
            Thread thread = new Thread(runnable, "db-readiness-probe");
            thread.setDaemon(true);
            return thread;
        };
        // Single-worker executor with SynchronousQueue guarantees at most one active DB probe at a time.
        this.probeExecutor = new ThreadPoolExecutor(
                1,
                1,
                0L,
                TimeUnit.MILLISECONDS,
                new SynchronousQueue<>(),
                daemonFactory,
                new ThreadPoolExecutor.AbortPolicy()
        );
    }

    public String getServiceName() {
        return serviceName;
    }

    public boolean isDatabaseReady() {
        long now = System.currentTimeMillis();
        CachedStatus cached = cachedStatus.get();
        if (cached != null && now < cached.expiresAtMs()) {
            return cached.up();
        }

        CompletableFuture<Boolean> probeFuture = inFlightProbe.get();
        if (probeFuture == null) {
            CompletableFuture<Boolean> created = new CompletableFuture<>();
            if (inFlightProbe.compareAndSet(null, created)) {
                probeFuture = created;
                submitProbe(created);
            } else {
                probeFuture = inFlightProbe.get();
            }
        }

        if (probeFuture == null) {
            return false;
        }

        try {
            return Boolean.TRUE.equals(probeFuture.get(probeTimeoutMs, TimeUnit.MILLISECONDS));
        } catch (TimeoutException e) {
            logger.warn("Database readiness probe exceeded {}ms timeout", probeTimeoutMs);
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (ExecutionException e) {
            return false;
        }
    }

    public void invalidateCache() {
        cachedStatus.set(null);
    }

    private void submitProbe(CompletableFuture<Boolean> future) {
        try {
            probeExecutor.execute(() -> {
                boolean up = false;
                try {
                    up = executeLightweightCheck();
                    updateCache(up);
                    future.complete(up);
                } catch (Exception e) {
                    updateCache(false);
                    future.complete(false);
                } finally {
                    inFlightProbe.compareAndSet(future, null);
                }
            });
        } catch (RejectedExecutionException e) {
            // A previous probe worker is still occupied (e.g., hung socket); avoid queueing probes.
            inFlightProbe.compareAndSet(future, null);
            updateCache(false);
            future.complete(false);
        }
    }

    private boolean executeLightweightCheck() {
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(READINESS_QUERY)) {
            statement.setQueryTimeout(queryTimeoutSeconds);
            try (ResultSet resultSet = statement.executeQuery()) {
                return resultSet.next();
            }
        } catch (Exception e) {
            logger.warn("Database readiness check failed ({})", e.getClass().getSimpleName());
            return false;
        }
    }

    private void updateCache(boolean up) {
        long ttl = up ? cacheTtlUpMs : cacheTtlDownMs;
        if (ttl > 0L) {
            cachedStatus.set(new CachedStatus(up, System.currentTimeMillis() + ttl));
        }
    }

    @PreDestroy
    public void shutdown() {
        probeExecutor.shutdownNow();
    }

    private record CachedStatus(boolean up, long expiresAtMs) {
    }
}
