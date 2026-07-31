package com.psdp.backend.repository;

import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    long countByRole(Role role);
    long countByTotalScoreGreaterThan(int score);
    long countByTotalScoreGreaterThanEqual(int score);
}
