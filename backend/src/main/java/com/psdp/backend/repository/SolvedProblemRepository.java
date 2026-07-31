package com.psdp.backend.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.SolvedProblem;

public interface SolvedProblemRepository extends JpaRepository<SolvedProblem, Long> {

    boolean existsByUserIdAndProblemId(Long userId, Long problemId);

    Optional<SolvedProblem> findByUserIdAndProblemId(Long userId, Long problemId);

    long countByUserId(Long userId);

    long countByUserIdAndProblemDifficulty(Long userId, Difficulty difficulty);

    List<SolvedProblem> findByUserId(Long userId);

    @Query("""
        SELECT sp FROM SolvedProblem sp
        WHERE sp.solvedAt >= :since
        """)
    List<SolvedProblem> findSolvedSince(@Param("since") LocalDateTime since);

    @Query("""
        SELECT sp FROM SolvedProblem sp
        WHERE sp.language = :language
        """)
    List<SolvedProblem> findByLanguage(@Param("language") String language);

    @Query("SELECT COUNT(sp) FROM SolvedProblem sp WHERE sp.user.id = :userId AND LOWER(sp.language) = :language")
    long countByUserIdAndLanguage(@Param("userId") Long userId, @Param("language") String language);

    @Query("SELECT COUNT(sp) FROM SolvedProblem sp WHERE sp.user.id = :userId AND sp.problem.difficulty = 'HARD'")
    long countByUserIdAndProblemDifficultyHard(@Param("userId") Long userId);
}
