package com.psdp.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class OutputNormalizerTest {

    @Test
    void trimsAndUnifiesNewlines() {
        assertTrue(OutputNormalizer.equalsNormalized("hello\r\n", "hello\n"));
        assertTrue(OutputNormalizer.equalsNormalized("  a  \n", "a"));
    }

    @Test
    void stripsTrailingSpacesPerLine() {
        assertEquals("a\nb", OutputNormalizer.normalize("a  \nb  "));
    }

    @Test
    void rejectsDifferentContent() {
        assertFalse(OutputNormalizer.equalsNormalized("1", "2"));
    }
}
