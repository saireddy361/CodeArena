package com.psdp.backend.ai.agent;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.util.XpUtil;

/**
 * Problem Agent — solved problems, languages, acceptance, difficulty,
 * recommendations and recent submissions. Used for SOLVED_TOTAL,
 * SOLVED_BY_LANGUAGE, DID_I_SOLVE, STRONGEST_LANGUAGE, WHAT_TO_SOLVE_NEXT,
 * REMAINING_HARD, LATEST_SUBMISSIONS, LAST_SUBMISSION_TIME and
 * LAST_WRONG_SUBMISSION intents.
 */
@Service
public class ProblemAgent {

    private static final Pattern PROBLEM_PAGE = Pattern.compile("/problems/(\\d+)");

    private final SolvedProblemRepository solvedRepo;
    private final SubmissionRepository submissionRepo;
    private final ProblemRepository problemRepo;

    public ProblemAgent(SolvedProblemRepository solvedRepo,
                        SubmissionRepository submissionRepo,
                        ProblemRepository problemRepo) {
        this.solvedRepo = solvedRepo;
        this.submissionRepo = submissionRepo;
        this.problemRepo = problemRepo;
    }

    public Map<String, Object> collect(AgentContext ctx, Map<String, Object> params) {
        User user = ctx.user();
        Map<String, Object> m = new LinkedHashMap<>();

        long solved = solvedRepo.countByUserId(user.getId());
        if (solved == 0) {
            solved = submissionRepo.countSolvedProblems(user.getId(), SubmissionStatus.ACCEPTED);
        }
        m.put("solvedTotal", solved);

        String lang = stringParam(params, "language");
        if (lang != null) {
            m.put("solvedByLanguage", countByLanguage(user, lang));
        }

        List<SolvedProblem> solvedList = solvedRepo.findByUserId(user.getId());
        List<Submission> submissions = submissionRepo.findByUserId(user.getId());
        Map<String, long[]> stats = languageStats(solvedList, submissions);
        m.put("languageStats", languageStatsJson(stats));

        // DID_I_SOLVE — resolve target from page context or the title they mentioned
        Problem target = null;
        Long pageId = extractProblemId(ctx.page());
        if (pageId != null) {
            target = problemRepo.findById(pageId).orElse(null);
        }
        if (target == null) {
            String title = stringParam(params, "problemTitle");
            if (title != null) {
                target = fuzzyFindProblem(title);
            }
        }
        if (target != null) {
            m.put("targetProblem", Map.of(
                    "title", target.getTitle(),
                    "difficulty", prettyDifficulty(target.getDifficulty()),
                    "points", xpOf(target)));
            m.put("didSolve", solvedRepo.findByUserIdAndProblemId(user.getId(), target.getId()).isPresent());
        }

        // Recommendations — hardest unsolved first
        m.put("recommendations", recommendations(user, solvedList));
        m.put("remainingHardCount", remainingHard(user, solvedList).size());
        m.put("remainingHard", remainingHard(user, solvedList));

        // Submissions
        m.put("latestSubmissions", latestSubmissions(user));
        Submission last = submissionRepo.findByUserIdOrderBySubmittedAtDesc(user.getId()).stream().findFirst().orElse(null);
        if (last != null) {
            m.put("lastSubmission", submissionJson(last));
        }
        Submission lastWrong = submissionRepo.findByUserIdOrderBySubmittedAtDesc(user.getId()).stream()
                .filter(s -> s.getStatus() != SubmissionStatus.ACCEPTED)
                .findFirst().orElse(null);
        if (lastWrong != null) {
            m.put("lastWrongSubmission", submissionJson(lastWrong));
        }
        return m;
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private long countByLanguage(User user, String lang) {
        return solvedRepo.findByUserId(user.getId()).stream()
                .filter(sp -> normalizeLang(sp.getLanguage()).equals(lang))
                .count();
    }

    private Map<String, long[]> languageStats(List<SolvedProblem> solvedList, List<Submission> submissions) {
        Map<String, long[]> stats = new LinkedHashMap<>();
        for (SolvedProblem sp : solvedList) {
            long[] v = stats.computeIfAbsent(normalizeLang(sp.getLanguage()), k -> new long[3]);
            v[0]++;
            v[2] += sp.getPointsAwarded() != null ? sp.getPointsAwarded() : 0;
        }
        for (Submission s : submissions) {
            long[] v = stats.computeIfAbsent(normalizeLang(s.getLanguage()), k -> new long[3]);
            if (s.getStatus() == SubmissionStatus.ACCEPTED) {
                v[1]++;
            }
        }
        return stats;
    }

    private List<Map<String, Object>> languageStatsJson(Map<String, long[]> stats) {
        List<Map<String, Object>> out = new ArrayList<>();
        stats.forEach((lang, v) -> out.add(Map.of(
                "language", prettyLang(lang),
                "solved", v[0],
                "acceptedSubmissions", v[1],
                "xp", v[2])));
        return out;
    }

    private List<Map<String, Object>> recommendations(User user, List<SolvedProblem> solvedList) {
        List<Long> solvedIds = solvedList.stream().map(sp -> sp.getProblem().getId()).toList();
        List<Problem> unsolved = problemRepo.findAll().stream()
                .filter(p -> !solvedIds.contains(p.getId()))
                .sorted((a, b) -> Integer.compare(
                        b.getDifficulty() != null ? b.getDifficulty().ordinal() : 0,
                        a.getDifficulty() != null ? a.getDifficulty().ordinal() : 0))
                .limit(3)
                .toList();
        return unsolved.stream().map(p -> Map.<String, Object>of(
                "title", p.getTitle(),
                "difficulty", prettyDifficulty(p.getDifficulty()),
                "points", xpOf(p))).toList();
    }

    private List<String> remainingHard(User user, List<SolvedProblem> solvedList) {
        List<Long> solvedIds = solvedList.stream().map(sp -> sp.getProblem().getId()).toList();
        return problemRepo.findAll().stream()
                .filter(p -> p.getDifficulty() == Difficulty.HARD && !solvedIds.contains(p.getId()))
                .map(Problem::getTitle)
                .limit(10)
                .toList();
    }

    private List<Map<String, Object>> latestSubmissions(User user) {
        return submissionRepo.findTop10ByUserIdOrderBySubmittedAtDesc(user.getId()).stream()
                .limit(5)
                .map(this::submissionJson)
                .toList();
    }

    private Map<String, Object> submissionJson(Submission s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("problem", s.getProblem() != null ? s.getProblem().getTitle() : null);
        m.put("language", s.getLanguage());
        m.put("status", s.getStatus() != null ? s.getStatus().name() : null);
        m.put("submittedAt", s.getSubmittedAt() != null ? s.getSubmittedAt().toString() : null);
        return m;
    }

    private Problem fuzzyFindProblem(String query) {
        if (query == null || query.isBlank()) return null;
        String q = query.toLowerCase(Locale.ROOT);
        List<Problem> problems = problemRepo.findAll();
        Problem best = null;
        int bestScore = 0;
        for (Problem p : problems) {
            String title = p.getTitle() == null ? "" : p.getTitle().toLowerCase(Locale.ROOT);
            int score = 0;
            for (String word : q.split("\\s+")) {
                if (word.length() < 3) continue;
                if (title.contains(word)) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                best = p;
            }
        }
        return bestScore >= 1 ? best : null;
    }

    private Long extractProblemId(String page) {
        if (page == null) return null;
        Matcher m = PROBLEM_PAGE.matcher(page);
        if (m.find()) {
            try {
                return Long.parseLong(m.group(1));
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "unknown";
        String l = lang.toLowerCase(Locale.ROOT).trim();
        return switch (l) {
            case "c++", "cplusplus" -> "cpp";
            case "js", "node", "nodejs" -> "javascript";
            case "springboot", "spring-boot" -> "spring";
            default -> l;
        };
    }

    private String prettyLang(String lang) {
        return switch (lang) {
            case "cpp" -> "C++";
            case "javascript" -> "JavaScript";
            case "spring" -> "Spring Boot";
            default -> lang == null || lang.isEmpty() ? "unknown"
                    : lang.substring(0, 1).toUpperCase(Locale.ROOT) + lang.substring(1);
        };
    }

    private String prettyDifficulty(Difficulty d) {
        if (d == null) return "Unknown";
        return d.name().substring(0, 1) + d.name().substring(1).toLowerCase(Locale.ROOT);
    }

    private int xpOf(Problem p) {
        return p.getPoints() != null ? p.getPoints() : XpUtil.defaultPoints(p.getDifficulty());
    }

    private String stringParam(Map<String, Object> params, String key) {
        Object v = params == null ? null : params.get(key);
        return v == null ? null : v.toString().trim();
    }
}
