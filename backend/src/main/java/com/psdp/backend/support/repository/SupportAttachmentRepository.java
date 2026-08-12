package com.psdp.backend.support.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.support.entity.SupportAttachment;
import com.psdp.backend.support.entity.SupportMessage;

public interface SupportAttachmentRepository extends JpaRepository<SupportAttachment, Long> {

    List<SupportAttachment> findByMessage(SupportMessage message);

    List<SupportAttachment> findByMessageIn(List<SupportMessage> messages);
}
