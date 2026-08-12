package com.psdp.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    List<Submission> findByUserId(Long userId);

    /** Latest submissions first */
    List<Submission> findByUserIdOrderBySubmittedAtDesc(Long userId);

    /** All submissions, latest first (admin) */
    List<Submission> findAllByOrderBySubmittedAtDesc();

    List<Submission> findByProblemId(Long problemId);

    long countByUserId(Long userId);

    long countByUserIdAndStatus(Long userId, SubmissionStatus status);

    long countByStatus(SubmissionStatus status);

    @Query("""
        SELECT COUNT(DISTINCT s.problem.id)
        FROM Submission s
        WHERE s.user.id = :userId
        AND s.status = :status
        """)
    long countSolvedProblems(
            @Param("userId") Long userId,
            @Param("status") SubmissionStatus status);

    List<Submission> findTop10ByUserIdOrderBySubmittedAtDesc(Long userId);

    @Query("""
        SELECT s.language, COUNT(s)
        FROM Submission s
        WHERE s.user.id = :userId
        GROUP BY s.language
        """)
    List<Object[]> countByLanguage(@Param("userId") Long userId);

    @Query("""
        SELECT COUNT(DISTINCT s.problem.id)
        FROM Submission s
        WHERE s.user.id = :userId
          AND s.status = :status
          AND s.problem.difficulty = :difficulty
        """)
    long countSolvedByDifficulty(
            @Param("userId") Long userId,
            @Param("status") SubmissionStatus status,
            @Param("difficulty") com.psdp.backend.entity.Difficulty difficulty);

    @Query("""
        SELECT s.language, COUNT(s)
        FROM Submission s
        WHERE s.status = :status
        GROUP BY s.language
        """)
    List<Object[]> countByLanguageForStatus(@Param("status") SubmissionStatus status);

    @Query("""
        SELECT s.problem.title, COUNT(s)
        FROM Submission s
        WHERE s.status = :status
        GROUP BY s.problem.title
        ORDER BY COUNT(s) DESC
        """)
    List<Object[]> countByProblemForStatus(@Param("status") SubmissionStatus status);
}