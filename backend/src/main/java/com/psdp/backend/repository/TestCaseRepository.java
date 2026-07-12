package com.psdp.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.TestCase;

public interface TestCaseRepository extends JpaRepository<TestCase, Long> {
    List<TestCase> findByProblemId(Long problemId);
    List<TestCase> findByProblemIdAndHiddenFalse(Long problemId);
    List<TestCase> findByProblemIdAndHiddenTrue(Long problemId);
    void deleteByProblemId(Long problemId);
}
