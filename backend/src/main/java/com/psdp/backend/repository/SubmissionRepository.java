package com.psdp.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    List<Submission> findByUserId(Long userId);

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

    @Query("""
        SELECT new com.psdp.backend.dto.LeaderboardResponse(
            u.fullName,
            COUNT(DISTINCT CASE WHEN s.status = com.psdp.backend.entity.SubmissionStatus.ACCEPTED
                THEN s.problem.id END),
            COUNT(s.id),
            CASE WHEN COUNT(s.id) = 0 THEN 0.0
                 ELSE (COUNT(DISTINCT CASE WHEN s.status = com.psdp.backend.entity.SubmissionStatus.ACCEPTED
                      THEN s.problem.id END) * 100.0 / COUNT(s.id)) END
        )
        FROM Submission s
        JOIN s.user u
        GROUP BY u.id, u.fullName
        HAVING COUNT(DISTINCT CASE WHEN s.status = com.psdp.backend.entity.SubmissionStatus.ACCEPTED
            THEN s.problem.id END) > 0
        ORDER BY COUNT(DISTINCT CASE WHEN s.status = com.psdp.backend.entity.SubmissionStatus.ACCEPTED
            THEN s.problem.id END) DESC,
            CASE WHEN COUNT(s.id) = 0 THEN 0.0
                 ELSE (COUNT(DISTINCT CASE WHEN s.status = com.psdp.backend.entity.SubmissionStatus.ACCEPTED
                      THEN s.problem.id END) * 100.0 / COUNT(s.id)) END DESC
        """)
    List<LeaderboardResponse> getLeaderboard();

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
}