package com.psdp.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * Safely adds Google-auth columns on existing databases.
 * Hibernate {@code ddl-auto=update} fails when adding {@code NOT NULL} columns
 * without a default because existing user rows would be null.
 */
@Component
@Order(5)
public class UserAuthSchemaFix implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(UserAuthSchemaFix.class);

    @PersistenceContext
    private EntityManager em;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        try {
            // 1) auth_provider — add nullable, backfill, then NOT NULL + default
            if (!columnExists("users", "auth_provider")) {
                em.createNativeQuery(
                                "ALTER TABLE users ADD COLUMN auth_provider varchar(20)")
                        .executeUpdate();
                log.info("Added users.auth_provider column");
            }

            em.createNativeQuery(
                            "UPDATE users SET auth_provider = 'LOCAL' WHERE auth_provider IS NULL")
                    .executeUpdate();

            em.createNativeQuery(
                            "ALTER TABLE users ALTER COLUMN auth_provider SET DEFAULT 'LOCAL'")
                    .executeUpdate();

            // SET NOT NULL only if still nullable
            if (isNullable("users", "auth_provider")) {
                em.createNativeQuery(
                                "ALTER TABLE users ALTER COLUMN auth_provider SET NOT NULL")
                        .executeUpdate();
                log.info("users.auth_provider set NOT NULL default LOCAL");
            }

            // 2) google_sub
            if (!columnExists("users", "google_sub")) {
                em.createNativeQuery(
                                "ALTER TABLE users ADD COLUMN google_sub varchar(128)")
                        .executeUpdate();
                log.info("Added users.google_sub column");
            }

            // 3) password may stay NOT NULL from older schema — allow null for Google users
            if (columnExists("users", "password") && !isNullable("users", "password")) {
                em.createNativeQuery(
                                "ALTER TABLE users ALTER COLUMN password DROP NOT NULL")
                        .executeUpdate();
                log.info("users.password is now nullable (Google accounts)");
            }
        } catch (Exception e) {
            log.warn("User auth schema fix skipped/partial: {}", e.getMessage());
        }
    }

    private boolean columnExists(String table, String column) {
        @SuppressWarnings("unchecked")
        var rows = em.createNativeQuery("""
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :table
                  AND column_name = :column
                """)
                .setParameter("table", table)
                .setParameter("column", column)
                .getResultList();
        return !rows.isEmpty();
    }

    private boolean isNullable(String table, String column) {
        @SuppressWarnings("unchecked")
        var rows = em.createNativeQuery("""
                SELECT is_nullable
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :table
                  AND column_name = :column
                """)
                .setParameter("table", table)
                .setParameter("column", column)
                .getResultList();
        if (rows.isEmpty()) {
            return true;
        }
        return "YES".equalsIgnoreCase(String.valueOf(rows.get(0)));
    }
}
