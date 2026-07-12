package com.psdp.backend.service;

/**
 * Deterministic stdout comparison for judge evaluation.
 */
public final class OutputNormalizer {
    private OutputNormalizer() {
    }

    public static String normalize(String text) {
        if (text == null) {
            return "";
        }
        // Unify newlines, strip trailing spaces per line, collapse blank lines at ends
        String[] lines = text.replace("\r\n", "\n").replace('\r', '\n').split("\n", -1);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].replaceAll("[ \\t]+$", "");
            if (i > 0) {
                sb.append('\n');
            }
            sb.append(line);
        }
        return sb.toString().strip();
    }

    public static boolean equalsNormalized(String actual, String expected) {
        return normalize(actual).equals(normalize(expected));
    }
}
