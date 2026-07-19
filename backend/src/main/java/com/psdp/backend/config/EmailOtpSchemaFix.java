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
 * email_otp previously had a unique constraint on email alone, which breaks
 * multi-purpose OTPs and causes duplicate-key on re-send. Fix schema to
 * unique(email, purpose) and keep one row per email when needed.
 */
@Component
@Order(20)
public class EmailOtpSchemaFix implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(EmailOtpSchemaFix.class);

    @PersistenceContext
    private EntityManager em;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        try {
            // Drop any unique constraint that is only on email (Hibernate-generated names vary)
            @SuppressWarnings("unchecked")
            var constraints = em.createNativeQuery("""
                    SELECT tc.constraint_name
                    FROM information_schema.table_constraints tc
                    JOIN information_schema.key_column_usage kcu
                      ON tc.constraint_name = kcu.constraint_name
                     AND tc.table_schema = kcu.table_schema
                    WHERE tc.table_schema = 'public'
                      AND tc.table_name = 'email_otp'
                      AND tc.constraint_type = 'UNIQUE'
                    GROUP BY tc.constraint_name
                    HAVING COUNT(*) = 1
                       AND MAX(kcu.column_name) = 'email'
                    """)
                    .getResultList();

            for (Object nameObj : constraints) {
                String name = String.valueOf(nameObj);
                em.createNativeQuery(
                                "ALTER TABLE email_otp DROP CONSTRAINT IF EXISTS " + name)
                        .executeUpdate();
                log.info("Dropped email-only unique constraint on email_otp: {}", name);
            }

            // Ensure composite unique (email, purpose)
            @SuppressWarnings("unchecked")
            var composite = em.createNativeQuery("""
                    SELECT 1
                    FROM information_schema.table_constraints
                    WHERE table_schema = 'public'
                      AND table_name = 'email_otp'
                      AND constraint_name = 'uk_email_otp_email_purpose'
                    """)
                    .getResultList();

            if (composite.isEmpty()) {
                // Remove duplicate (email, purpose) rows keeping the latest id
                em.createNativeQuery("""
                        DELETE FROM email_otp a
                        USING email_otp b
                        WHERE a.email = b.email
                          AND a.purpose = b.purpose
                          AND a.id < b.id
                        """)
                        .executeUpdate();

                em.createNativeQuery("""
                        ALTER TABLE email_otp
                        ADD CONSTRAINT uk_email_otp_email_purpose
                        UNIQUE (email, purpose)
                        """)
                        .executeUpdate();
                log.info("Added unique constraint uk_email_otp_email_purpose (email, purpose)");
            }
        } catch (Exception e) {
            log.warn("email_otp schema fix skipped: {}", e.getMessage());
        }
    }
}
