package com.psdp.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.SandboxProgram;

public interface SandboxProgramRepository extends JpaRepository<SandboxProgram, Long> {
    List<SandboxProgram> findByUserIdOrderByUpdatedAtDesc(Long userId);

    Optional<SandboxProgram> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
