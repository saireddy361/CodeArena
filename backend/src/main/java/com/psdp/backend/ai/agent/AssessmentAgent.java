package com.psdp.backend.ai.agent;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.assessment.entity.Assessment;
import com.psdp.backend.assessment.entity.AssessmentStatus;
import com.psdp.backend.assessment.repository.AssessmentParticipantRepository;
import com.psdp.backend.assessment.repository.AssessmentRepository;

/**
 * Assessment Agent — attended assessments, results and open/upcoming
 * assessments. Used for ASSESSMENTS_ATTENDED and AVAILABLE_ASSESSMENTS.
 */
@Service
public class AssessmentAgent {

    private final AssessmentParticipantRepository participantRepo;
    private final AssessmentRepository assessmentRepo;

    public AssessmentAgent(AssessmentParticipantRepository participantRepo,
                           AssessmentRepository assessmentRepo) {
        this.participantRepo = participantRepo;
        this.assessmentRepo = assessmentRepo;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("attendedCount",
                participantRepo.findByEmailIgnoreCaseOrderByRegisteredAtDesc(ctx.email()).size());
        m.put("availableAssessments", assessmentRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> a.getStatus() == AssessmentStatus.SCHEDULED
                        || a.getStatus() == AssessmentStatus.RUNNING)
                .limit(8)
                .map(a -> Map.<String, Object>of(
                        "name", a.getName(),
                        "status", a.getStatus().name(),
                        "createdAt", a.getCreatedAt() != null ? a.getCreatedAt().toString() : null))
                .toList());
        return m;
    }
}
