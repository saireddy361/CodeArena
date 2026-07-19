package com.psdp.backend.util;

import com.psdp.backend.entity.Difficulty;

public final class XpUtil {
    private XpUtil() {}

    public static int defaultPoints(Difficulty difficulty) {
        if (difficulty == null) {
            return 10;
        }
        return switch (difficulty) {
            case EASY -> 10;
            case MEDIUM -> 25;
            case HARD -> 50;
        };
    }

    /**
     * Level curve: Level 1 at 0 XP, then every ~100 XP grows slightly.
     * level = floor(sqrt(totalScore / 25)) + 1
     */
    public static int levelFromXp(int totalScore) {
        if (totalScore <= 0) {
            return 1;
        }
        return (int) Math.floor(Math.sqrt(totalScore / 25.0)) + 1;
    }

    /** XP required to reach the given level (level 1 = 0). */
    public static int xpForLevel(int level) {
        if (level <= 1) {
            return 0;
        }
        return (level - 1) * (level - 1) * 25;
    }

    public static int xpToNextLevel(int totalScore) {
        int level = levelFromXp(totalScore);
        return Math.max(0, xpForLevel(level + 1) - totalScore);
    }
}
