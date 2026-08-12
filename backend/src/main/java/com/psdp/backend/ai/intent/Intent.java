package com.psdp.backend.ai.intent;

/**
 * Every question the AI assistant can answer. Intents map to live data
 * resolvers in {@code AiAssistantService}.
 */
public enum Intent {

    // ---------- General ----------
    GREETING,
    HELP,
    THANKS,
    UNKNOWN,

    // ---------- User: progress & stats ----------
    SOLVED_TOTAL,
    SOLVED_BY_LANGUAGE,
    DID_I_SOLVE,
    STRONGEST_LANGUAGE,
    WHAT_TO_SOLVE_NEXT,
    REMAINING_HARD,
    MY_STATS,
    MY_RANK,
    MY_LEVEL_XP,
    MY_BADGES,
    MY_STREAK,
    ACCURACY,

    // ---------- User: submissions ----------
    LATEST_SUBMISSIONS,
    LAST_SUBMISSION_TIME,
    LAST_WRONG_SUBMISSION,

    // ---------- User: certificates ----------
    CERTIFICATE_COUNT,
    CERTIFICATE_ELIGIBILITY,
    CERTIFICATE_WHY_NOT,

    // ---------- User: assessments ----------
    ASSESSMENTS_ATTENDED,
    AVAILABLE_ASSESSMENTS,

    // ---------- User: support ----------
    MY_TICKETS,
    TICKET_STATUS,

    // ---------- User: account/identity ----------
    WHO_AM_I,
    ACCOUNT_HELP,
    FEATURE_INFO,

    // ---------- User: calendar / schedule ----------
    CALENDAR_TODAY,
    CALENDAR_NEXT_ASSESSMENT,
    CALENDAR_TASKS_PENDING,
    CALENDAR_SCHEDULE,
    CALENDAR_CERT_WHEN,
    CALENDAR_CREATE_REMINDER,
    CALENDAR_CREATE_TASK,
    CALENDAR_INTERVIEW,

    // ---------- Admin: platform analytics ----------
    ADMIN_USER_COUNT,
    ADMIN_PROBLEM_COUNT,
    ADMIN_JAVA_PROBLEMS,
    ADMIN_TOP_USERS,
    ADMIN_MOST_SOLVED_LANG,
    ADMIN_MOST_FAILED_PROBLEM,
    ADMIN_PENDING_TICKETS,
    ADMIN_CERTS_TODAY,
    ADMIN_TOP_ASSESSMENT,
    ADMIN_SUBMISSION_COUNT
}
