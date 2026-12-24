package org.example.customersupportchat.config;

import org.example.customersupportchat.entity.UsersEntity;
import org.example.customersupportchat.repository.UsersRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Locale;

@Component
public class AdminInitializer implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(AdminInitializer.class);
    private static final int MIN_PASSWORD_LENGTH = 8;

    private final UsersRepository usersRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;

    public AdminInitializer(
            UsersRepository usersRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.admin.email:}") String adminEmail,
            @Value("${app.bootstrap.admin.password:}") String adminPassword,
            @Value("${app.bootstrap.admin.name:System Administrator}") String adminName) {
        this.usersRepository = usersRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean emailProvided = adminEmail != null && !adminEmail.isBlank();
        boolean passwordProvided = adminPassword != null && !adminPassword.isBlank();

        if (!emailProvided && !passwordProvided) {
            logger.info("Initial admin provisioning skipped (INITIAL_ADMIN_EMAIL/INITIAL_ADMIN_PASSWORD not set).");
            return;
        }

        if (!emailProvided || !passwordProvided) {
            throw new IllegalStateException(
                    "Both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be provided for initial admin provisioning.");
        }

        if (adminPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                    "INITIAL_ADMIN_PASSWORD must be at least " + MIN_PASSWORD_LENGTH + " characters long.");
        }

        String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        if (usersRepository.existsByEmail(normalizedEmail)) {
            logger.info("Initial admin account already exists; skipping provisioning.");
            return;
        }

        UsersEntity admin = new UsersEntity();
        admin.setEmail(normalizedEmail);
        admin.setName((adminName != null && !adminName.isBlank()) ? adminName.trim() : "System Administrator");
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole(UsersEntity.Role.ADMIN);
        admin.setCreatedAt(LocalDateTime.now());
        usersRepository.save(admin);

        logger.info("Initial admin account provisioned successfully.");
    }
}
