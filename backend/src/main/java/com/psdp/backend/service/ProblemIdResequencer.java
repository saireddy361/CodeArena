package com.psdp.backend.service;

import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * Keeps {@code problems.id} dense starting at 1 after deletes/creates.
 * Updates all FKs that reference problem_id, then resets the PostgreSQL sequence.
 */
@Service
public class ProblemIdResequencer {
    private static final Logger log = LoggerFactory.getLogger(ProblemIdResequencer.class);

    private static final String[] CHILD_TABLES = {
            "test_cases",
            "submissions",
            "solved_problems",
            "user_problem_progress"
    };

    @PersistenceContext
    private EntityManager em;

    /**
     * Renumber problems to 1..N in current id order (stable relative order).
     * Safe to call when already sequential (no-op aside from sequence fix).
     */
    @Transactional
    public void resequence() {
        @SuppressWarnings("unchecked")
        List<Number> idNums = em.createNativeQuery(
                        "SELECT id FROM problems ORDER BY id ASC")
                .getResultList();

        List<Long> oldIds = new ArrayList<>(idNums.size());
        for (Number n : idNums) {
            oldIds.add(n.longValue());
        }

        boolean sequential = true;
        for (int i = 0; i < oldIds.size(); i++) {
            if (!oldIds.get(i).equals((long) (i + 1))) {
                sequential = false;
                break;
            }
        }

        if (sequential) {
            resetSequence(oldIds.size());
            return;
        }

        log.info("Resequencing {} problem IDs to 1..{}", oldIds.size(), oldIds.size());

        // Drop FKs so we can renumber parent + children freely
        List<String[]> dropped = dropProblemForeignKeys();

        try {
            // Free the positive id space via negation
            em.createNativeQuery("UPDATE problems SET id = -id").executeUpdate();
            for (String table : CHILD_TABLES) {
                em.createNativeQuery(
                                "UPDATE " + table + " SET problem_id = -problem_id WHERE problem_id IS NOT NULL")
                        .executeUpdate();
            }
            em.flush();

            // Map -oldId → new sequential id
            for (int i = 0; i < oldIds.size(); i++) {
                long oldId = oldIds.get(i);
                long newId = i + 1L;
                long tempId = -oldId;

                em.createNativeQuery("UPDATE problems SET id = :newId WHERE id = :tempId")
                        .setParameter("newId", newId)
                        .setParameter("tempId", tempId)
                        .executeUpdate();

                for (String table : CHILD_TABLES) {
                    em.createNativeQuery(
                                    "UPDATE " + table
                                            + " SET problem_id = :newId WHERE problem_id = :tempId")
                            .setParameter("newId", newId)
                            .setParameter("tempId", tempId)
                            .executeUpdate();
                }
            }
            em.flush();
        } finally {
            recreateForeignKeys(dropped);
        }

        resetSequence(oldIds.size());
        em.clear();
        log.info("Problem IDs resequenced to 1..{}", oldIds.size());
    }

    private void resetSequence(int count) {
        long next = Math.max(1, count);
        try {
            // PostgreSQL: keep sequence in sync so next insert is count+1
            em.createNativeQuery(
                            "SELECT setval(pg_get_serial_sequence('problems', 'id'), :v, true)")
                    .setParameter("v", next)
                    .getSingleResult();
        } catch (Exception e) {
            log.warn("Could not reset problems id sequence: {}", e.getMessage());
        }
    }

    /**
     * @return list of {constraint_name, table_name} that were dropped
     */
    @SuppressWarnings("unchecked")
    private List<String[]> dropProblemForeignKeys() {
        List<Object[]> rows = em.createNativeQuery("""
                SELECT tc.constraint_name, tc.table_name
                FROM information_schema.table_constraints AS tc
                JOIN information_schema.key_column_usage AS kcu
                  ON tc.constraint_name = kcu.constraint_name
                 AND tc.table_schema = kcu.table_schema
                JOIN information_schema.constraint_column_usage AS ccu
                  ON ccu.constraint_name = tc.constraint_name
                 AND ccu.table_schema = tc.table_schema
                WHERE tc.constraint_type = 'FOREIGN KEY'
                  AND tc.table_schema = 'public'
                  AND ccu.table_name = 'problems'
                  AND kcu.column_name = 'problem_id'
                """)
                .getResultList();

        List<String[]> dropped = new ArrayList<>();
        for (Object[] row : rows) {
            String name = String.valueOf(row[0]);
            String table = String.valueOf(row[1]);
            em.createNativeQuery(
                            "ALTER TABLE " + table + " DROP CONSTRAINT IF EXISTS " + name)
                    .executeUpdate();
            dropped.add(new String[]{name, table});
        }
        return dropped;
    }

    private void recreateForeignKeys(List<String[]> dropped) {
        for (String[] pair : dropped) {
            String name = pair[0];
            String table = pair[1];
            // Recreate as plain FK (ON DELETE/UPDATE default NO ACTION)
            try {
                em.createNativeQuery(
                                "ALTER TABLE " + table
                                        + " ADD CONSTRAINT " + name
                                        + " FOREIGN KEY (problem_id) REFERENCES problems(id)")
                        .executeUpdate();
            } catch (Exception e) {
                log.warn("Could not recreate FK {} on {}: {}", name, table, e.getMessage());
            }
        }
    }
}
