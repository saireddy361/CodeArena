package com.psdp.backend.calendar.entity;

/** Where a calendar event came from. Auto events are derived from live platform data. */
public enum EventSource {
    MANUAL,
    ASSESSMENT,
    CONTEST,
    CERTIFICATE,
    AUTO
}
