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
 * Wipes the problem bank and reseeds 150 full problems (50 Easy / 50 Medium / 50 Hard)
 * with starter codes, sample + hidden tests, hints, and editorials.
 *
 * Controlled by {@code app.seed.problems.force=true}.
 * Set {@code app.seed.problems.force=false} after first successful seed to skip wipe on restart.
 */
@Component
@Order(100)
public class ProblemDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(ProblemDataSeeder.class);

    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;

    @PersistenceContext
    private EntityManager entityManager;

    /** When true, always wipe + reseed. When false, seed only if catalog v3 already present. */
    @org.springframework.beans.factory.annotation.Value("${app.seed.problems.force:true}")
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

        if (!forceReseed && isV3) {
            log.info("Problem seed skipped — catalog v3 already present ({} problems)", existing);
            return;
        }

        log.info("Wiping problem-related data (force={}, existing={})...", forceReseed, existing);
        wipeAllProblemData();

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

        log.info("Seeded {} problems (Easy={}, Medium={}, Hard={}). Set app.seed.problems.force=false to avoid wipe on restart.",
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
