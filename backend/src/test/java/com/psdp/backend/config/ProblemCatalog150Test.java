package com.psdp.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.psdp.backend.config.ProblemCatalog150.SeedProblem;
import com.psdp.backend.entity.Difficulty;

class ProblemCatalog150Test {

    @Test
    void catalogHasExactly150UniqueProblemsWithFullContent() {
        List<SeedProblem> all = ProblemCatalog150.all();
        assertEquals(150, all.size());

        long easy = all.stream().filter(p -> p.difficulty() == Difficulty.EASY).count();
        long medium = all.stream().filter(p -> p.difficulty() == Difficulty.MEDIUM).count();
        long hard = all.stream().filter(p -> p.difficulty() == Difficulty.HARD).count();
        assertEquals(50, easy);
        assertEquals(50, medium);
        assertEquals(50, hard);

        Set<String> titles = new HashSet<>();
        for (SeedProblem p : all) {
            assertNotNull(p.title());
            assertFalse(p.title().isBlank());
            assertFalse(titles.contains(p.title().toLowerCase()), "Duplicate title: " + p.title());
            titles.add(p.title().toLowerCase());

            assertNotNull(p.description());
            assertNotNull(p.hint1());
            assertNotNull(p.hint2());
            assertNotNull(p.hint3());
            assertNotNull(p.editorialExplanation());
            assertNotNull(p.editorialSolution());
            assertNotNull(p.starterJava());
            assertNotNull(p.starterPython());
            assertNotNull(p.starterCpp());
            assertNotNull(p.starterC());
            assertNotNull(p.starterJs());
            assertEquals(true, p.samples().size() >= 3,
                    () -> p.title() + " samples=" + p.samples().size());
            assertEquals(true, p.hidden().size() >= 10,
                    () -> p.title() + " hidden=" + p.hidden().size());

            // Constraints should be clean bullets, no LaTeX markers
            assertNotNull(p.constraints());
            assertFalse(p.constraints().contains("$"), p.title() + " has $ in constraints");
            assertFalse(p.constraints().contains("\\le"), p.title() + " has \\le in constraints");
            assertFalse(p.constraints().contains("\\ge"), p.title() + " has \\ge in constraints");
        }
    }

    @Test
    void constraintsFormatterProducesBullets() {
        String raw = "$1 \\le N \\le 10^5$, $|A_i| \\le 10^9$";
        String formatted = ProblemCatalog150.formatConstraints(raw);
        assertFalse(formatted.contains("$"));
        assertFalse(formatted.contains("\\le"));
        assertEquals(true, formatted.contains("<=") || formatted.contains("1"));
        assertEquals(true, formatted.trim().startsWith("-"));
    }
}
