package com.psdp.backend.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.config.ProblemCatalog150.SeedProblem;
import com.psdp.backend.config.ProblemCatalog150.TC;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.TestCaseRepository;
import com.psdp.backend.util.XpUtil;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * Seeds the problem bank with 150 full problems (50 Easy / 50 Medium / 50 Hard)
 * with starter codes, sample + hidden tests, hints, and editorials.
 *
 * <p><b>Default is safe:</b> does not wipe existing data on restart.
 * Set {@code app.seed.problems.force=true} only when you intentionally want to
 * wipe problems <em>and</em> all submissions / progress and reseed from scratch.
 */
@Component
@Order(100)
public class ProblemDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(ProblemDataSeeder.class);

    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * When true, wipe submissions/progress/problems and reseed.
     * Default false so server restarts never zero out user submissions.
     */
    @org.springframework.beans.factory.annotation.Value("${app.seed.problems.force:false}")
    private boolean forceReseed;

    public ProblemDataSeeder(
            ProblemRepository problemRepository,
            TestCaseRepository testCaseRepository) {
        this.problemRepository = problemRepository;
        this.testCaseRepository = testCaseRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        long existing = problemRepository.count();
        boolean isV3 = existing == 150 && problemRepository.findAll().stream()
                .anyMatch(p -> "Sum of Two Integers".equals(p.getTitle())
                        && p.getStarterCodeJava() != null
                        && p.getHint1() != null
                        && p.getEditorialExplanation() != null);

        // Catalog already correct — never touch user data on restart
        if (isV3 && !forceReseed) {
            log.info("Problem seed skipped — catalog v3 already present ({} problems). Submissions preserved.", existing);
            return;
        }

        // Data exists but force is off — do NOT wipe (this was zeroing submissions every restart)
        if (!forceReseed && existing > 0) {
            log.warn(
                    "Problem seed skipped — {} problems already exist and app.seed.problems.force=false. "
                            + "Submissions and progress are preserved. "
                            + "Set app.seed.problems.force=true only if you intentionally want a full wipe + reseed.",
                    existing);
            return;
        }

        if (forceReseed && existing > 0) {
            log.warn("FORCE RESEED: wiping problem-related data (this deletes ALL submissions/progress)...");
            wipeAllProblemData();
        } else {
            log.info("Seeding problem catalog into empty database...");
        }

        List<SeedProblem> catalog = ProblemCatalog150.all();
        int easy = 0, medium = 0, hard = 0;
        for (SeedProblem seed : catalog) {
            save(seed);
            switch (seed.difficulty()) {
                case EASY -> easy++;
                case MEDIUM -> medium++;
                case HARD -> hard++;
            }
        }

        log.info(
                "Seeded {} problems (Easy={}, Medium={}, Hard={}). "
                        + "Keep app.seed.problems.force=false so restarts do not wipe submissions.",
                catalog.size(), easy, medium, hard);
    }

    private void wipeAllProblemData() {
        // Order matters for FK constraints
        entityManager.createQuery("DELETE FROM SubmissionResult").executeUpdate();
        entityManager.createQuery("DELETE FROM Submission").executeUpdate();
        entityManager.createQuery("DELETE FROM SolvedProblem").executeUpdate();
        entityManager.createQuery("DELETE FROM UserProblemProgress").executeUpdate();
        entityManager.createQuery("DELETE FROM TestCase").executeUpdate();
        entityManager.createQuery("DELETE FROM Problem").executeUpdate();
        entityManager.flush();
        entityManager.clear();
        log.info("Wipe complete — submissions/results/solved/progress/tests/problems cleared");
    }

    private void save(SeedProblem seed) {
        int points = seed.difficulty() != null && seed.difficulty().name() != null
                ? XpUtil.defaultPoints(seed.difficulty())
                : 10;

        Problem problem = Problem.builder()
                .title(seed.title())
                .difficulty(seed.difficulty())
                .points(points)
                .description(seed.description())
                .inputFormat(seed.inputFormat())
                .outputFormat(seed.outputFormat())
                .constraints(seed.constraints())
                .sampleInput(seed.samples().isEmpty() ? "" : seed.samples().get(0).input())
                .sampleOutput(seed.samples().isEmpty() ? "" : seed.samples().get(0).output())
                .topics(seed.topics())
                .starterCodeJava(seed.starterJava())
                .starterCodePython(seed.starterPython())
                .starterCodeCpp(seed.starterCpp())
                .starterCodeC(seed.starterC())
                .starterCodeJavascript(seed.starterJs())
                .hint1(seed.hint1())
                .hint2(seed.hint2())
                .hint3(seed.hint3())
                .editorialExplanation(seed.editorialExplanation())
                .editorialAlgorithm(seed.editorialAlgorithm())
                .editorialComplexity(seed.editorialComplexity())
                .editorialSolution(seed.editorialSolution())
                .editorialFailThreshold(3)
                .build();
        problem = problemRepository.save(problem);

        // Persist at least 3 sample + 10 hidden (catalog already enforces this)
        List<TC> samples = seed.samples();
        List<TC> hidden = seed.hidden();
        for (TC tc : samples) {
            testCaseRepository.save(TestCase.builder()
                    .problem(problem)
                    .input(normalize(tc.input()))
                    .expectedOutput(normalize(tc.output()))
                    .hidden(false)
                    .build());
        }
        for (TC tc : hidden) {
            testCaseRepository.save(TestCase.builder()
                    .problem(problem)
                    .input(normalize(tc.input()))
                    .expectedOutput(normalize(tc.output()))
                    .hidden(true)
                    .build());
        }
    }

    private static String normalize(String s) {
        if (s == null) {
            return "";
        }
        // Keep newlines; strip only trailing spaces on each line and final newline for judge consistency
        return s.replace("\r\n", "\n").stripTrailing();
    }
}
