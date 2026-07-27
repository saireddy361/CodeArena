package com.psdp.backend.execution;

/**
 * Judge0 CE language IDs used by the online compiler and problem judge.
 * @see <a href="https://ce.judge0.com">Judge0 CE</a>
 */
public enum Judge0Language {
    JAVA(62),
    PYTHON(71),
    CPP(54),
    C(50),
    JAVASCRIPT(63),
    TYPESCRIPT(74),
    CSHARP(51),
    GO(60),
    RUBY(72),
    PHP(68);

    private final int id;

    Judge0Language(int id) {
        this.id = id;
    }

    public int getId() {
        return id;
    }

    public static Judge0Language fromName(String language) {
        if (language == null || language.isBlank()) {
            return JAVA;
        }

        String normalized = language.trim().toLowerCase();
        return switch (normalized) {
            case "python", "py", "python3" -> PYTHON;
            case "c++", "cpp", "cplusplus" -> CPP;
            case "c" -> C;
            case "javascript", "js", "node", "nodejs" -> JAVASCRIPT;
            case "typescript", "ts" -> TYPESCRIPT;
            case "c#", "csharp", "cs", "c-sharp" -> CSHARP;
            case "go", "golang" -> GO;
            case "ruby", "rb" -> RUBY;
            case "php" -> PHP;
            case "java" -> JAVA;
            default -> JAVA;
        };
    }
}
