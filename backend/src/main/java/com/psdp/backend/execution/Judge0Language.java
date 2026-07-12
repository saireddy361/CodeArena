package com.psdp.backend.execution;

public enum Judge0Language {
    JAVA(62),
    PYTHON(71),
    CPP(54),
    JAVASCRIPT(63);

    private final int id;

    Judge0Language(int id) {
        this.id = id;
    }

    public int getId() {
        return id;
    }

    public static Judge0Language fromName(String language) {
        if (language == null) {
            return JAVA;
        }

        String normalized = language.trim().toLowerCase();
        return switch (normalized) {
            case "python", "py" -> PYTHON;
            case "c++", "cpp", "c" -> CPP;
            case "javascript", "js" -> JAVASCRIPT;
            default -> JAVA;
        };
    }
}
