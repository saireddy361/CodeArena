package com.psdp.backend.ai.agent;

import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.ai.intent.Intent;

/**
 * Agent Router — the "specialized agent" step of the pipeline. Given the
 * detected intent it routes to the right specialized agent, which collects
 * live data from the database. Gemini only ever sees the returned maps.
 */
@Service
public class AgentRouter {

    private final ProfileAgent profileAgent;
    private final ProblemAgent problemAgent;
    private final AssessmentAgent assessmentAgent;
    private final CertificateAgent certificateAgent;
    private final SupportAgent supportAgent;
    private final LeaderboardAgent leaderboardAgent;
    private final AdminAnalyticsAgent adminAgent;
    private final CalendarAgent calendarAgent;

    public AgentRouter(ProfileAgent profileAgent,
                       ProblemAgent problemAgent,
                       AssessmentAgent assessmentAgent,
                       CertificateAgent certificateAgent,
                       SupportAgent supportAgent,
                       LeaderboardAgent leaderboardAgent,
                       AdminAnalyticsAgent adminAgent,
                       CalendarAgent calendarAgent) {
        this.profileAgent = profileAgent;
        this.problemAgent = problemAgent;
        this.assessmentAgent = assessmentAgent;
        this.certificateAgent = certificateAgent;
        this.supportAgent = supportAgent;
        this.leaderboardAgent = leaderboardAgent;
        this.adminAgent = adminAgent;
        this.calendarAgent = calendarAgent;
    }

    public Map<String, Object> collect(AgentContext ctx, Intent intent, Map<String, Object> params) {
        return switch (intent) {
            // No live data needed for these — Gemini answers from context alone.
            case GREETING, HELP, THANKS, UNKNOWN, ACCOUNT_HELP, FEATURE_INFO -> Map.of();

            case MY_STATS, MY_LEVEL_XP, MY_BADGES, MY_STREAK, ACCURACY, WHO_AM_I ->
                    profileAgent.collect(ctx);

            case MY_RANK ->
                    leaderboardAgent.collect(ctx);

            case SOLVED_TOTAL, SOLVED_BY_LANGUAGE, DID_I_SOLVE, STRONGEST_LANGUAGE, WHAT_TO_SOLVE_NEXT,
                 REMAINING_HARD, LATEST_SUBMISSIONS, LAST_SUBMISSION_TIME, LAST_WRONG_SUBMISSION ->
                    problemAgent.collect(ctx, params);

            case ASSESSMENTS_ATTENDED, AVAILABLE_ASSESSMENTS ->
                    assessmentAgent.collect(ctx);

            case CERTIFICATE_COUNT, CERTIFICATE_ELIGIBILITY, CERTIFICATE_WHY_NOT ->
                    certificateAgent.collect(ctx);

            case MY_TICKETS, TICKET_STATUS ->
                    supportAgent.collect(ctx);

            case CALENDAR_TODAY, CALENDAR_NEXT_ASSESSMENT, CALENDAR_TASKS_PENDING, CALENDAR_SCHEDULE,
                 CALENDAR_CERT_WHEN, CALENDAR_CREATE_REMINDER, CALENDAR_CREATE_TASK, CALENDAR_INTERVIEW ->
                    calendarAgent.collect(ctx);

            case ADMIN_USER_COUNT, ADMIN_PROBLEM_COUNT, ADMIN_JAVA_PROBLEMS, ADMIN_TOP_USERS,
                 ADMIN_MOST_SOLVED_LANG, ADMIN_MOST_FAILED_PROBLEM, ADMIN_PENDING_TICKETS,
                 ADMIN_CERTS_TODAY, ADMIN_TOP_ASSESSMENT, ADMIN_SUBMISSION_COUNT ->
                    adminAgent.collect(ctx);
        };
    }
}
