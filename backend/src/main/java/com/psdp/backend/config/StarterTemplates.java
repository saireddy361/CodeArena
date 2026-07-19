package com.psdp.backend.config;

/**
 * Multi-language starter templates for competitive-programming style I/O.
 */
public final class StarterTemplates {
    private StarterTemplates() {}

    public static String java(String comment) {
        return """
                import java.util.*;

                public class Main {
                    public static void main(String[] args) {
                        Scanner sc = new Scanner(System.in);
                        // %s
                        // TODO: read input and solve
                    }
                }
                """.formatted(comment).stripIndent();
    }

    public static String python(String comment) {
        return """
                import sys

                def main():
                    data = sys.stdin.read().strip().split()
                    # %s
                    # TODO: parse input and solve
                    pass

                if __name__ == "__main__":
                    main()
                """.formatted(comment).stripIndent();
    }

    public static String cpp(String comment) {
        return """
                #include <bits/stdc++.h>
                using namespace std;

                int main() {
                    ios::sync_with_stdio(false);
                    cin.tie(nullptr);
                    // %s
                    // TODO: read input and solve
                    return 0;
                }
                """.formatted(comment).stripIndent();
    }

    public static String c(String comment) {
        return """
                #include <stdio.h>

                int main() {
                    // %s
                    // TODO: read input and solve
                    return 0;
                }
                """.formatted(comment).stripIndent();
    }

    public static String javascript(String comment) {
        return """
                const fs = require('fs');
                const input = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
                // %s
                // TODO: parse input and solve
                """.formatted(comment).stripIndent();
    }
}
