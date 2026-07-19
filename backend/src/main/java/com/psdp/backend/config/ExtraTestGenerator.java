package com.psdp.backend.config;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import com.psdp.backend.config.ProblemCatalog150.TC;

/**
 * Generates additional valid (input, output) pairs for known problem titles
 * so every problem can reach 3 samples + 10 hidden with unique cases.
 */
public final class ExtraTestGenerator {
    private ExtraTestGenerator() {}

    public static List<TC> forTitle(String title) {
        if (title == null) {
            return List.of();
        }
        String t = title.toLowerCase(Locale.ROOT);
        List<TC> list = new ArrayList<>();

        if (t.contains("sum of two integers")) {
            for (int a = -20; a <= 20; a += 3) {
                for (int b = -15; b <= 15; b += 5) {
                    list.add(tc(a + " " + b, String.valueOf(a + b)));
                }
            }
        } else if (t.contains("maximum of two")) {
            int[][] pairs = {{1, 2}, {9, 0}, {-9, -1}, {100, 99}, {-100, 100}, {0, 0}, {7, -7}, {50, 50}};
            for (int[] p : pairs) {
                list.add(tc(p[0] + " " + p[1], String.valueOf(Math.max(p[0], p[1]))));
            }
        } else if (t.contains("absolute difference")) {
            int[][] pairs = {{0, 0}, {1, 100}, {-5, 5}, {8, 3}, {-10, -3}, {999, 1}};
            for (int[] p : pairs) {
                list.add(tc(p[0] + " " + p[1], String.valueOf(Math.abs(p[0] - p[1]))));
            }
        } else if (t.contains("even or odd")) {
            for (int n : new int[]{0, 1, 2, -1, -2, 15, 100, 999, -100, 42}) {
                list.add(tc(String.valueOf(n), n % 2 == 0 ? "Even" : "Odd"));
            }
        } else if (t.contains("sign of number")) {
            for (int n : new int[]{0, 1, -1, 50, -50, 999, -999}) {
                String o = n > 0 ? "Positive" : (n < 0 ? "Negative" : "Zero");
                list.add(tc(String.valueOf(n), o));
            }
        } else if (t.equals("factorial") || t.startsWith("factorial")) {
            long f = 1;
            for (int n = 0; n <= 12; n++) {
                if (n > 0) {
                    f *= n;
                }
                list.add(tc(String.valueOf(n), String.valueOf(f == 0 ? 1 : f)));
            }
            // fix 0!
            list.clear();
            long[] facts = {1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800, 39916800L, 479001600L};
            for (int n = 0; n <= 12; n++) {
                list.add(tc(String.valueOf(n), String.valueOf(facts[n])));
            }
        } else if (t.contains("fibonacci")) {
            long a = 1, b = 1;
            for (int n = 1; n <= 30; n++) {
                if (n == 1 || n == 2) {
                    list.add(tc(String.valueOf(n), "1"));
                } else {
                    long c = a + b;
                    a = b;
                    b = c;
                    list.add(tc(String.valueOf(n), String.valueOf(b)));
                }
            }
        } else if (t.contains("sum from 1 to n")) {
            for (int n : new int[]{1, 2, 3, 6, 15, 50, 99, 500, 12345}) {
                list.add(tc(String.valueOf(n), String.valueOf((long) n * (n + 1) / 2)));
            }
        } else if (t.contains("power a^b") || t.contains("power a")) {
            int[][] ab = {{2, 0}, {2, 1}, {2, 5}, {3, 3}, {4, 3}, {5, 2}, {6, 2}, {1, 10}, {9, 2}, {8, 2}};
            for (int[] p : ab) {
                list.add(tc(p[0] + " " + p[1], String.valueOf((long) Math.pow(p[0], p[1]))));
            }
        } else if (t.contains("count digits")) {
            for (String n : new String[]{"0", "1", "9", "10", "99", "100", "9999", "123456789", "1000000000000000"}) {
                list.add(tc(n, String.valueOf(n.length())));
            }
        } else if (t.contains("palindrome number")) {
            for (String n : new String[]{"0", "1", "11", "12", "1221", "12321", "1001", "100", "123454321"}) {
                list.add(tc(n, n.equals(new StringBuilder(n).reverse().toString()) ? "Yes" : "No"));
            }
        } else if (t.contains("reverse digits")) {
            for (String n : new String[]{"0", "1", "10", "100", "123", "1200", "9009", "1002003"}) {
                list.add(tc(n, String.valueOf(Long.parseLong(new StringBuilder(n).reverse().toString()
                        .replaceFirst("^0+(?!$)", "")))));
            }
            // simpler
            list.clear();
            for (long n : new long[]{0, 1, 10, 100, 123, 1200, 9009, 5600, 1002003, 9876543210L}) {
                long rev = 0, x = n;
                while (x > 0) {
                    rev = rev * 10 + x % 10;
                    x /= 10;
                }
                list.add(tc(String.valueOf(n), String.valueOf(rev)));
            }
        } else if (t.contains("gcd")) {
            int[][] pairs = {{0, 0}, {0, 7}, {12, 18}, {17, 19}, {100, 10}, {54, 24}, {270, 192}, {1, 1}};
            for (int[] p : pairs) {
                list.add(tc(p[0] + " " + p[1], String.valueOf(gcd(p[0], p[1]))));
            }
        } else if (t.contains("lcm")) {
            int[][] pairs = {{1, 1}, {4, 6}, {3, 9}, {8, 12}, {15, 25}, {7, 5}, {21, 6}};
            for (int[] p : pairs) {
                list.add(tc(p[0] + " " + p[1], String.valueOf(p[0] / gcd(p[0], p[1]) * p[1])));
            }
        } else if (t.contains("prime check")) {
            for (int n : new int[]{1, 2, 3, 4, 5, 9, 11, 15, 17, 20, 29, 97, 100, 121}) {
                list.add(tc(String.valueOf(n), isPrime(n) ? "Yes" : "No"));
            }
        } else if (t.contains("sum of digits")) {
            for (String n : new String[]{"0", "9", "10", "99", "123", "999", "1001", "456", "99999"}) {
                int s = 0;
                for (char c : n.toCharArray()) {
                    s += c - '0';
                }
                list.add(tc(n, String.valueOf(s)));
            }
        } else if (t.contains("leap year")) {
            for (int y : new int[]{1900, 2000, 2004, 2100, 2023, 2024, 1600, 1700, 2012, 2019}) {
                boolean leap = (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0);
                list.add(tc(String.valueOf(y), leap ? "Yes" : "No"));
            }
        } else if (t.contains("celsius")) {
            for (int c : new int[]{-40, -10, 0, 20, 25, 37, 50, 100}) {
                list.add(tc(String.valueOf(c), String.valueOf(c * 9 / 5 + 32)));
            }
        } else if (t.contains("simple interest")) {
            int[][] vals = {{1000, 5, 2}, {100, 10, 1}, {2000, 4, 3}, {999, 3, 2}, {50, 2, 2}, {1, 1, 1}};
            for (int[] v : vals) {
                list.add(tc(v[0] + " " + v[1] + " " + v[2], String.valueOf(v[0] * v[1] * v[2] / 100)));
            }
        } else if (t.contains("min of three")) {
            int[][] t3 = {{1, 2, 3}, {3, 1, 2}, {-1, 0, 1}, {5, 5, 5}, {9, 8, 7}, {-5, -5, -4}};
            for (int[] p : t3) {
                list.add(tc(p[0] + " " + p[1] + " " + p[2], String.valueOf(Math.min(p[0], Math.min(p[1], p[2])))));
            }
        } else if (t.contains("string length")) {
            for (String s : new String[]{"a", "ab", "hello", "CodeArena", "Programming", "xyz", "Z"}) {
                list.add(tc(s, String.valueOf(s.length())));
            }
        } else if (t.contains("string reverse")) {
            for (String s : new String[]{"a", "ab", "abc", "Code", "racecar", "Hi", "xyz"}) {
                list.add(tc(s, new StringBuilder(s).reverse().toString()));
            }
        } else if (t.contains("vowel count")) {
            for (String s : new String[]{"hello", "xyz", "AEIOU", "rhythm", "Education", "a", "bcd"}) {
                int c = 0;
                for (char ch : s.toLowerCase(Locale.ROOT).toCharArray()) {
                    if ("aeiou".indexOf(ch) >= 0) {
                        c++;
                    }
                }
                list.add(tc(s, String.valueOf(c)));
            }
        } else if (t.contains("uppercase")) {
            for (String s : new String[]{"hello", "AbC", "java", "X", "codeArena", "z"}) {
                list.add(tc(s, s.toUpperCase(Locale.ROOT)));
            }
        } else if (t.contains("character frequency") || t.contains("frequency of a")) {
            for (String s : new String[]{"banana", "Apple", "xyz", "AAAA", "aAa", "bc", "a"}) {
                int c = 0;
                for (char ch : s.toLowerCase(Locale.ROOT).toCharArray()) {
                    if (ch == 'a') {
                        c++;
                    }
                }
                list.add(tc(s, String.valueOf(c)));
            }
        } else if (t.contains("array sum")) {
            list.add(tc("4\n1 2 3 4", "10"));
            list.add(tc("5\n-1 -2 -3 -4 -5", "-15"));
            list.add(tc("3\n0 0 0", "0"));
            list.add(tc("2\n100 200", "300"));
            list.add(tc("6\n1 1 1 1 1 1", "6"));
            list.add(tc("1\n-42", "-42"));
            list.add(tc("3\n10 -5 5", "10"));
            list.add(tc("4\n9 8 7 6", "30"));
        } else if (t.contains("array maximum")) {
            list.add(tc("3\n-5 -1 -9", "-1"));
            list.add(tc("4\n1 1 1 1", "1"));
            list.add(tc("5\n10 20 5 30 15", "30"));
            list.add(tc("2\n0 -1", "0"));
            list.add(tc("1\n-100", "-100"));
            list.add(tc("6\n1 2 3 4 5 6", "6"));
            list.add(tc("3\n100 99 101", "101"));
            list.add(tc("4\n-1 -2 -3 -4", "-1"));
        } else if (t.contains("array minimum")) {
            list.add(tc("3\n5 1 9", "1"));
            list.add(tc("4\n1 1 1 1", "1"));
            list.add(tc("5\n10 20 5 30 15", "5"));
            list.add(tc("2\n0 -1", "-1"));
            list.add(tc("1\n42", "42"));
            list.add(tc("6\n6 5 4 3 2 1", "1"));
            list.add(tc("3\n-1 0 1", "-1"));
            list.add(tc("4\n7 3 9 3", "3"));
        } else if (t.contains("count even")) {
            list.add(tc("5\n1 3 5 7 9", "0"));
            list.add(tc("5\n2 4 6 8 10", "5"));
            list.add(tc("4\n0 1 2 3", "2"));
            list.add(tc("3\n-2 -4 -6", "3"));
            list.add(tc("1\n1", "0"));
            list.add(tc("1\n0", "1"));
            list.add(tc("6\n1 2 3 4 5 6", "3"));
            list.add(tc("2\n11 13", "0"));
        } else if (t.contains("linear search")) {
            list.add(tc("5 1\n1 2 3 4 5", "1"));
            list.add(tc("5 5\n1 2 3 4 5", "5"));
            list.add(tc("4 8\n1 2 3 4", "-1"));
            list.add(tc("3 2\n2 2 2", "1"));
            list.add(tc("1 0\n0", "1"));
            list.add(tc("6 4\n1 3 5 4 6 7", "4"));
            list.add(tc("2 9\n9 1", "1"));
            list.add(tc("4 0\n1 2 0 3", "3"));
        } else if (t.contains("print 1 to n")) {
            for (int n = 1; n <= 12; n++) {
                StringBuilder sb = new StringBuilder();
                for (int i = 1; i <= n; i++) {
                    if (i > 1) {
                        sb.append(' ');
                    }
                    sb.append(i);
                }
                list.add(tc(String.valueOf(n), sb.toString()));
            }
        } else if (t.contains("multiplication table")) {
            for (int n : new int[]{1, 3, 4, 6, 7, 8, 9, 10, 11, 12}) {
                StringBuilder sb = new StringBuilder();
                for (int i = 1; i <= 10; i++) {
                    if (i > 1) {
                        sb.append(' ');
                    }
                    sb.append(n * i);
                }
                list.add(tc(String.valueOf(n), sb.toString()));
            }
        } else if (t.contains("average of array")) {
            list.add(tc("4\n1 2 3 4", "2"));
            list.add(tc("3\n10 10 10", "10"));
            list.add(tc("5\n0 0 0 0 0", "0"));
            list.add(tc("2\n1 2", "1"));
            list.add(tc("1\n8", "8"));
            list.add(tc("6\n1 1 1 1 1 1", "1"));
            list.add(tc("3\n2 2 3", "2"));
            list.add(tc("4\n5 5 5 6", "5"));
        } else if (t.contains("second largest")) {
            list.add(tc("5\n5 4 3 2 1", "4"));
            list.add(tc("4\n1 1 1 2", "1"));
            list.add(tc("3\n9 9 8", "8"));
            list.add(tc("2\n3 1", "1"));
            list.add(tc("6\n10 10 10 9 8 7", "9"));
            list.add(tc("1\n1", "-1"));
            list.add(tc("4\n0 0 0 0", "-1"));
            list.add(tc("5\n-1 -2 -3 -4 -5", "-2"));
        } else if (t.contains("positive negative zero") || t.contains("count positive")) {
            list.add(tc("4\n1 -1 0 2", "2 1 1"));
            list.add(tc("3\n-1 -2 -3", "0 3 0"));
            list.add(tc("3\n1 2 3", "3 0 0"));
            list.add(tc("2\n0 0", "0 0 2"));
            list.add(tc("5\n0 1 -1 0 2", "2 1 2"));
            list.add(tc("1\n-5", "0 1 0"));
            list.add(tc("1\n5", "1 0 0"));
            list.add(tc("6\n1 1 1 -1 -1 0", "3 2 1"));
        } else if (t.contains("swap two")) {
            int[][] pairs = {{1, 2}, {0, 0}, {-1, 5}, {100, 200}, {9, 0}, {7, 7}};
            for (int[] p : pairs) {
                list.add(tc(p[0] + " " + p[1], p[1] + " " + p[0]));
            }
        } else if (t.contains("area of rectangle")) {
            int[][] dims = {{1, 1}, {2, 3}, {5, 5}, {10, 20}, {7, 8}, {100, 2}};
            for (int[] d : dims) {
                list.add(tc(d[0] + " " + d[1], String.valueOf((long) d[0] * d[1])));
            }
        } else if (t.contains("perimeter")) {
            int[][] dims = {{1, 1}, {2, 3}, {5, 5}, {10, 20}, {7, 8}, {100, 1}};
            for (int[] d : dims) {
                list.add(tc(d[0] + " " + d[1], String.valueOf(2L * (d[0] + d[1]))));
            }
        } else if (t.contains("square check") || t.contains("perfect square")) {
            for (long n : new long[]{0, 1, 2, 3, 4, 8, 9, 15, 16, 100, 121, 1000000000000L}) {
                long r = (long) Math.sqrt(n);
                list.add(tc(String.valueOf(n), r * r == n ? "Yes" : "No"));
            }
        } else if (t.contains("cube of number")) {
            for (int n : new int[]{-5, -2, -1, 0, 1, 2, 3, 6, 10, 12}) {
                list.add(tc(String.valueOf(n), String.valueOf((long) n * n * n)));
            }
        } else if (t.contains("last digit")) {
            for (String n : new String[]{"0", "7", "10", "99", "123", "1000", "9876543210"}) {
                list.add(tc(n, String.valueOf(n.charAt(n.length() - 1))));
            }
        } else if (t.contains("first digit")) {
            for (String n : new String[]{"1", "5", "10", "99", "123", "98765", "456", "999999999999999999"}) {
                list.add(tc(n, String.valueOf(n.charAt(0))));
            }
        } else if (t.contains("sum of even")) {
            for (int n : new int[]{1, 2, 3, 4, 5, 7, 10, 20, 100, 999}) {
                long k = n / 2;
                list.add(tc(String.valueOf(n), String.valueOf(k * (k + 1))));
            }
        } else if (t.contains("divisible by 3 and 5")) {
            for (int n : new int[]{1, 3, 5, 15, 30, 45, 10, 9, 150, 7}) {
                list.add(tc(String.valueOf(n), n % 15 == 0 ? "Yes" : "No"));
            }
        } else if (t.contains("next even")) {
            for (int n : new int[]{-3, -2, -1, 0, 1, 2, 3, 4, 99, 100}) {
                list.add(tc(String.valueOf(n), String.valueOf(n % 2 == 0 ? n + 2 : n + 1)));
            }
        } else if (t.contains("binary of n") || t.contains("binary representation")) {
            for (int n : new int[]{1, 2, 3, 4, 5, 8, 10, 15, 16, 255, 1024}) {
                list.add(tc(String.valueOf(n), Integer.toBinaryString(n)));
            }
        } else if (t.contains("hamming") || t.contains("set bits")) {
            for (int n : new int[]{0, 1, 2, 3, 5, 7, 8, 15, 16, 1024, 255}) {
                list.add(tc(String.valueOf(n), String.valueOf(Integer.bitCount(n))));
            }
        } else if (t.contains("ascii")) {
            for (char c : new char[]{'A', 'a', '0', ' ', 'Z', '~', '9', 'b'}) {
                list.add(tc(String.valueOf(c), String.valueOf((int) c)));
            }
        } else if (t.contains("day of week")) {
            String[] days = {"Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"};
            for (int d = 0; d <= 6; d++) {
                list.add(tc(String.valueOf(d), days[d]));
            }
        } else if (t.contains("climbing stairs")) {
            int[] ways = {0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89};
            for (int n = 1; n <= 10; n++) {
                list.add(tc(String.valueOf(n), String.valueOf(ways[n])));
            }
        } else if (t.contains("sort ascending")) {
            list.add(tc("3\n3 2 1", "1 2 3"));
            list.add(tc("4\n5 1 4 2", "1 2 4 5"));
            list.add(tc("5\n0 0 0 0 1", "0 0 0 0 1"));
            list.add(tc("2\n-5 -1", "-5 -1"));
            list.add(tc("6\n9 8 7 6 5 4", "4 5 6 7 8 9"));
            list.add(tc("1\n0", "0"));
            list.add(tc("4\n2 2 2 1", "1 2 2 2"));
            list.add(tc("3\n10 10 9", "9 10 10"));
        } else if (t.contains("sort descending")) {
            list.add(tc("3\n1 2 3", "3 2 1"));
            list.add(tc("4\n5 1 4 2", "5 4 2 1"));
            list.add(tc("5\n0 0 0 0 1", "1 0 0 0 0"));
            list.add(tc("2\n-5 -1", "-1 -5"));
            list.add(tc("1\n7", "7"));
            list.add(tc("4\n2 2 2 1", "2 2 2 1"));
            list.add(tc("3\n9 9 9", "9 9 9"));
            list.add(tc("6\n1 3 5 2 4 6", "6 5 4 3 2 1"));
        } else if (t.contains("missing number")) {
            list.add(tc("3\n1 3", "2"));
            list.add(tc("4\n1 2 4", "3"));
            list.add(tc("5\n2 3 4 5", "1"));
            list.add(tc("5\n1 2 3 4", "5"));
            list.add(tc("6\n1 2 3 5 6", "4"));
            list.add(tc("2\n2", "1"));
            list.add(tc("7\n1 2 3 4 5 7", "6"));
            list.add(tc("4\n4 3 1", "2"));
        } else if (t.contains("single number xor") || t.contains("single number")) {
            list.add(tc("3\n2 2 1", "1"));
            list.add(tc("5\n4 1 2 1 2", "4"));
            list.add(tc("1\n0", "0"));
            list.add(tc("7\n5 5 6 6 7 8 8", "7"));
            list.add(tc("3\n9 9 10", "10"));
            list.add(tc("5\n1 1 2 2 3", "3"));
            list.add(tc("3\n0 1 0", "1"));
            list.add(tc("5\n11 12 12 11 13", "13"));
        } else if (t.contains("grid") && t.contains("path") || t.contains("unique paths") || t.contains("hard practice path")) {
            // n,m paths
            int[][] nm = {{1, 1}, {1, 5}, {5, 1}, {2, 3}, {3, 2}, {3, 3}, {4, 4}, {2, 5}};
            for (int[] p : nm) {
                list.add(tc(p[0] + " " + p[1], String.valueOf(uniquePaths(p[0], p[1]))));
            }
        } else if (t.contains("easy practice")) {
            // N + k where k parsed from title
            int k = extractTrailingInt(title, 1);
            for (int n : new int[]{-5, -1, 0, 1, 2, 10, 100, 999, -100, 50}) {
                list.add(tc(String.valueOf(n), String.valueOf(n + k)));
            }
        } else {
            // Generic extras empty — pad will cycle existing cases
        }

        // Cap size to keep seed reasonable
        if (list.size() > 40) {
            return new ArrayList<>(list.subList(0, 40));
        }
        return list;
    }

    private static int extractTrailingInt(String title, int def) {
        String[] parts = title.trim().split("\\s+");
        try {
            return Integer.parseInt(parts[parts.length - 1]);
        } catch (Exception e) {
            return def;
        }
    }

    private static long uniquePaths(int n, int m) {
        long[][] dp = new long[n][m];
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < m; j++) {
                if (i == 0 && j == 0) {
                    dp[i][j] = 1;
                } else {
                    dp[i][j] = (i > 0 ? dp[i - 1][j] : 0) + (j > 0 ? dp[i][j - 1] : 0);
                }
            }
        }
        return dp[n - 1][m - 1] % 1_000_000_007L;
    }

    private static int gcd(int a, int b) {
        a = Math.abs(a);
        b = Math.abs(b);
        while (b != 0) {
            int t = a % b;
            a = b;
            b = t;
        }
        return a;
    }

    private static boolean isPrime(int n) {
        if (n <= 1) {
            return false;
        }
        if (n <= 3) {
            return true;
        }
        if (n % 2 == 0) {
            return false;
        }
        for (int i = 3; i * (long) i <= n; i += 2) {
            if (n % i == 0) {
                return false;
            }
        }
        return true;
    }

    private static TC tc(String in, String out) {
        return new TC(in, out);
    }
}
