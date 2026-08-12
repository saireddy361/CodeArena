package com.psdp.backend.ai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.ai.entity.AiConversation;
import com.psdp.backend.entity.User;

public interface AiConversationRepository extends JpaRepository<AiConversation, Long> {

    List<AiConversation> findByUserAndSessionIdOrderByCreatedAtAsc(User user, String sessionId);
}
