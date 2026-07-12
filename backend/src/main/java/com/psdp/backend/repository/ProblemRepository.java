package com.psdp.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.Problem;

public interface ProblemRepository extends JpaRepository<Problem, Long> {}
