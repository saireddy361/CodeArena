package com.psdp.backend.config;

import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.TestCaseRepository;

/**
 * Seeds 100 problems with sample + hidden test cases when the DB is empty
 * (or has fewer than 100 problems). Safe to re-run: skips if already seeded.
 */
@Component
@Order(100)
public class ProblemDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(ProblemDataSeeder.class);
    private static final int TARGET = 100;

    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;

    public ProblemDataSeeder(
            ProblemRepository problemRepository,
            TestCaseRepository testCaseRepository) {
        this.problemRepository = problemRepository;
        this.testCaseRepository = testCaseRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        long existing = problemRepository.count();
        if (existing >= TARGET) {
            log.info("Problem seed skipped — already have {} problems", existing);
            return;
        }
        java.util.Set<String> existingTitles = problemRepository.findAll().stream()
                .map(p -> p.getTitle() == null ? "" : p.getTitle().toLowerCase())
                .collect(java.util.stream.Collectors.toSet());

        List<Seed> seeds = catalog();
        int added = 0;
        for (Seed seed : seeds) {
            if (existingTitles.size() + added >= TARGET && problemRepository.count() >= TARGET) {
                break;
            }
            if (existingTitles.contains(seed.title.toLowerCase())) {
                continue;
            }
            save(seed);
            existingTitles.add(seed.title.toLowerCase());
            added++;
        }
        log.info("Problem seed complete — added {} problems (total now {})",
                added, problemRepository.count());
    }

    private void save(Seed seed) {
        Problem problem = Problem.builder()
                .title(seed.title)
                .difficulty(seed.difficulty)
                .description(seed.description)
                .inputFormat(seed.inputFormat)
                .outputFormat(seed.outputFormat)
                .constraints(seed.constraints)
                .sampleInput(seed.samples.isEmpty() ? "" : seed.samples.get(0).input)
                .sampleOutput(seed.samples.isEmpty() ? "" : seed.samples.get(0).output)
                .topics(seed.topics)
                .build();
        problem = problemRepository.save(problem);

        for (TC tc : seed.samples) {
            testCaseRepository.save(TestCase.builder()
                    .problem(problem)
                    .input(tc.input)
                    .expectedOutput(tc.output)
                    .hidden(false)
                    .build());
        }
        for (TC tc : seed.hidden) {
            testCaseRepository.save(TestCase.builder()
                    .problem(problem)
                    .input(tc.input)
                    .expectedOutput(tc.output)
                    .hidden(true)
                    .build());
        }
    }

    /* ===================== Catalog of 100 problems ===================== */

    private List<Seed> catalog() {
        List<Seed> list = new ArrayList<>(TARGET);

        // 1
        list.add(p("Sum of Two Integers", Difficulty.EASY, "Math,Basics",
                "Read two integers and print their sum.",
                "Two integers A and B separated by space.",
                "A single integer — the sum A+B.",
                "−10^9 ≤ A,B ≤ 10^9",
                List.of(tc("2 3", "5"), tc("-1 5", "4")),
                List.of(tc("100 200", "300"), tc("0 0", "0"), tc("-50 -50", "-100"))));

        // 2
        list.add(p("Maximum of Two Numbers", Difficulty.EASY, "Math,Basics",
                "Print the maximum of two integers.",
                "Two integers A and B.",
                "The larger of A and B. If equal, print either.",
                "−10^9 ≤ A,B ≤ 10^9",
                List.of(tc("4 9", "9"), tc("10 3", "10")),
                List.of(tc("7 7", "7"), tc("-5 -2", "-2"), tc("0 -1", "0"))));

        // 3
        list.add(p("Absolute Difference", Difficulty.EASY, "Math",
                "Print the absolute difference of two integers.",
                "Two integers A and B.",
                "A single non-negative integer |A−B|.",
                "−10^9 ≤ A,B ≤ 10^9",
                List.of(tc("10 3", "7"), tc("3 10", "7")),
                List.of(tc("5 5", "0"), tc("-3 4", "7"), tc("100 -50", "150"))));

        // 4
        list.add(p("Even or Odd", Difficulty.EASY, "Math,Basics",
                "Determine whether an integer is even or odd.",
                "A single integer N.",
                "Print \"Even\" if N is even, otherwise \"Odd\".",
                "−10^9 ≤ N ≤ 10^9",
                List.of(tc("4", "Even"), tc("7", "Odd")),
                List.of(tc("0", "Even"), tc("-2", "Even"), tc("-3", "Odd"))));

        // 5
        list.add(p("Sign of Number", Difficulty.EASY, "Math",
                "Print Positive, Negative, or Zero for the given integer.",
                "A single integer N.",
                "\"Positive\", \"Negative\", or \"Zero\".",
                "−10^9 ≤ N ≤ 10^9",
                List.of(tc("5", "Positive"), tc("-3", "Negative")),
                List.of(tc("0", "Zero"), tc("1", "Positive"), tc("-100", "Negative"))));

        // 6
        list.add(p("Factorial", Difficulty.EASY, "Math,Loops",
                "Compute N! (factorial of N).",
                "A single integer N (0 ≤ N ≤ 12).",
                "A single integer N!.",
                "0 ≤ N ≤ 12",
                List.of(tc("5", "120"), tc("0", "1")),
                List.of(tc("1", "1"), tc("7", "5040"), tc("10", "3628800"))));

        // 7
        list.add(p("Nth Fibonacci", Difficulty.EASY, "Math,DP",
                "Print the N-th Fibonacci number where F(1)=1, F(2)=1, F(n)=F(n-1)+F(n-2).",
                "A single integer N (1 ≤ N ≤ 40).",
                "F(N).",
                "1 ≤ N ≤ 40",
                List.of(tc("1", "1"), tc("6", "8")),
                List.of(tc("2", "1"), tc("10", "55"), tc("20", "6765"))));

        // 8
        list.add(p("Sum from 1 to N", Difficulty.EASY, "Math",
                "Print the sum of integers from 1 to N.",
                "A single integer N.",
                "1+2+…+N.",
                "1 ≤ N ≤ 10^6",
                List.of(tc("5", "15"), tc("1", "1")),
                List.of(tc("10", "55"), tc("100", "5050"), tc("1000", "500500"))));

        // 9
        list.add(p("Power A^B", Difficulty.EASY, "Math",
                "Compute A raised to the power B (A^B). B is non-negative.",
                "Two integers A and B.",
                "A^B as an integer.",
                "0 ≤ A ≤ 20, 0 ≤ B ≤ 10",
                List.of(tc("2 10", "1024"), tc("5 0", "1")),
                List.of(tc("3 4", "81"), tc("10 3", "1000"), tc("7 2", "49"))));

        // 10
        list.add(p("Count Digits", Difficulty.EASY, "Math",
                "Count the number of digits in a non-negative integer N. Treat 0 as 1 digit.",
                "A single integer N.",
                "Digit count.",
                "0 ≤ N ≤ 10^15",
                List.of(tc("12345", "5"), tc("0", "1")),
                List.of(tc("9", "1"), tc("100", "3"), tc("9876543210", "10"))));

        // 11
        list.add(p("Palindrome Number", Difficulty.EASY, "Math,Two Pointers",
                "Check if N is a palindrome (reads the same forward and backward).",
                "A single non-negative integer N.",
                "Print \"Yes\" if palindrome else \"No\".",
                "0 ≤ N ≤ 10^12",
                List.of(tc("121", "Yes"), tc("123", "No")),
                List.of(tc("0", "Yes"), tc("1221", "Yes"), tc("10", "No"))));

        // 12
        list.add(p("Reverse Digits", Difficulty.EASY, "Math",
                "Reverse the digits of a non-negative integer N. Leading zeros in reverse are dropped.",
                "A single integer N.",
                "The reversed number.",
                "0 ≤ N ≤ 10^12",
                List.of(tc("123", "321"), tc("100", "1")),
                List.of(tc("0", "0"), tc("9", "9"), tc("5600", "65"))));

        // 13
        list.add(p("GCD of Two Numbers", Difficulty.EASY, "Math",
                "Compute the greatest common divisor of A and B.",
                "Two non-negative integers A and B.",
                "GCD(A,B).",
                "0 ≤ A,B ≤ 10^9",
                List.of(tc("12 18", "6"), tc("7 13", "1")),
                List.of(tc("0 5", "5"), tc("100 25", "25"), tc("54 24", "6"))));

        // 14
        list.add(p("LCM of Two Numbers", Difficulty.EASY, "Math",
                "Compute the least common multiple of A and B (A,B > 0).",
                "Two positive integers A and B.",
                "LCM(A,B).",
                "1 ≤ A,B ≤ 10^5",
                List.of(tc("4 6", "12"), tc("5 7", "35")),
                List.of(tc("3 9", "9"), tc("8 12", "24"), tc("15 25", "75"))));

        // 15
        list.add(p("Prime Check", Difficulty.EASY, "Math,Number Theory",
                "Check whether N is a prime number.",
                "A single integer N.",
                "\"Yes\" if prime else \"No\".",
                "1 ≤ N ≤ 10^6",
                List.of(tc("7", "Yes"), tc("1", "No")),
                List.of(tc("2", "Yes"), tc("9", "No"), tc("97", "Yes"))));

        // 16
        list.add(p("Sum of Digits", Difficulty.EASY, "Math",
                "Print the sum of digits of N.",
                "A single non-negative integer N.",
                "Sum of digits.",
                "0 ≤ N ≤ 10^15",
                List.of(tc("123", "6"), tc("999", "27")),
                List.of(tc("0", "0"), tc("1001", "2"), tc("456", "15"))));

        // 17
        list.add(p("Leap Year", Difficulty.EASY, "Math,Conditionals",
                "Check if a year is a leap year (Gregorian rules).",
                "A single integer year Y.",
                "\"Yes\" if leap year else \"No\".",
                "1 ≤ Y ≤ 9999",
                List.of(tc("2024", "Yes"), tc("1900", "No")),
                List.of(tc("2000", "Yes"), tc("2023", "No"), tc("1600", "Yes"))));

        // 18
        list.add(p("Celsius to Fahrenheit", Difficulty.EASY, "Math",
                "Convert temperature from Celsius to Fahrenheit: F = C * 9/5 + 32. Print as integer using floor of exact formula with integer math: F = C*9/5 + 32.",
                "A single integer C.",
                "Integer Fahrenheit value.",
                "−100 ≤ C ≤ 100",
                List.of(tc("0", "32"), tc("100", "212")),
                List.of(tc("37", "98"), tc("-40", "-40"), tc("25", "77"))));

        // 19
        list.add(p("Simple Interest", Difficulty.EASY, "Math",
                "Compute simple interest floor(P*R*T/100) as integer.",
                "Three integers P R T (principal, rate, time).",
                "Integer simple interest.",
                "1 ≤ P,R,T ≤ 10000",
                List.of(tc("1000 5 2", "100"), tc("500 10 1", "50")),
                List.of(tc("2000 4 3", "240"), tc("100 100 1", "100"), tc("999 3 2", "59"))));

        // 20
        list.add(p("Min of Three", Difficulty.EASY, "Math",
                "Print the minimum of three integers.",
                "Three integers A B C.",
                "The minimum value.",
                "−10^9 ≤ A,B,C ≤ 10^9",
                List.of(tc("3 1 2", "1"), tc("5 5 5", "5")),
                List.of(tc("-1 0 1", "-1"), tc("10 20 5", "5"), tc("7 3 9", "3"))));

        // 21
        list.add(p("String Length", Difficulty.EASY, "Strings",
                "Print the length of the given string (no spaces in input).",
                "A single string S (1 ≤ |S| ≤ 1000) without spaces.",
                "Length of S.",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("hello", "5"), tc("a", "1")),
                List.of(tc("CodeArena", "9"), tc("xyz", "3"), tc("programming", "11"))));

        // 22
        list.add(p("Reverse String", Difficulty.EASY, "Strings",
                "Reverse a string without spaces.",
                "A single string S.",
                "The reversed string.",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("abc", "cba"), tc("hello", "olleh")),
                List.of(tc("a", "a"), tc("racecar", "racecar"), tc("Code", "edoC"))));

        // 23
        list.add(p("Palindrome String", Difficulty.EASY, "Strings,Two Pointers",
                "Check if S is a palindrome (case-sensitive).",
                "A single string S without spaces.",
                "\"Yes\" or \"No\".",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("aba", "Yes"), tc("ab", "No")),
                List.of(tc("a", "Yes"), tc("AbA", "Yes"), tc("Abc", "No"))));

        // 24
        list.add(p("Count Vowels", Difficulty.EASY, "Strings",
                "Count vowels (a,e,i,o,u case-insensitive) in S.",
                "A single string S without spaces.",
                "Vowel count.",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("hello", "2"), tc("AEIOU", "5")),
                List.of(tc("xyz", "0"), tc("Apple", "2"), tc("rhythm", "0"))));

        // 25
        list.add(p("Uppercase Count", Difficulty.EASY, "Strings",
                "Count uppercase English letters in S.",
                "A single string S without spaces.",
                "Count of uppercase letters.",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("HeLLo", "3"), tc("abc", "0")),
                List.of(tc("ABC", "3"), tc("aBcDe", "2"), tc("Z", "1"))));

        // 26
        list.add(p("Are Strings Equal", Difficulty.EASY, "Strings",
                "Check if two strings are exactly equal.",
                "Two lines: string A then string B (no spaces).",
                "\"Yes\" or \"No\".",
                "1 ≤ |A|,|B| ≤ 1000",
                List.of(tc("abc\nabc", "Yes"), tc("ab\nac", "No")),
                List.of(tc("x\nx", "Yes"), tc("Hello\nhello", "No"), tc("aa\naa", "Yes"))));

        // 27
        list.add(p("First and Last Character", Difficulty.EASY, "Strings",
                "Print the first and last character of S concatenated.",
                "A single string S (|S| ≥ 1).",
                "Two characters (first+last).",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("hello", "ho"), tc("a", "aa")),
                List.of(tc("Code", "Ce"), tc("xy", "xy"), tc("Z", "ZZ"))));

        // 28
        list.add(p("Character Frequency", Difficulty.EASY, "Strings,Hashing",
                "Count how many times the first character of S appears in S.",
                "A single string S.",
                "Frequency of S[0].",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("banana", "1"), tc("aaaa", "4")),
                List.of(tc("abcaba", "3"), tc("zzzz", "4"), tc("x", "1"))));

        // 29
        list.add(p("Word Count", Difficulty.EASY, "Strings",
                "Count words in a line separated by single spaces (no leading/trailing spaces).",
                "One line of text.",
                "Number of words.",
                "1 ≤ length ≤ 1000",
                List.of(tc("hello world", "2"), tc("one", "1")),
                List.of(tc("a b c d", "4"), tc("Code Arena rocks", "3"), tc("hi", "1"))));

        // 30
        list.add(p("Longest Word Length", Difficulty.EASY, "Strings",
                "Print the length of the longest word in a line (words separated by single spaces).",
                "One line of words.",
                "Max word length.",
                "1 ≤ length ≤ 1000",
                List.of(tc("I love programming", "11"), tc("hi", "2")),
                List.of(tc("a bb ccc", "3"), tc("java python", "6"), tc("ok go", "2"))));

        // 31
        list.add(p("Array Sum", Difficulty.EASY, "Arrays",
                "Sum all elements of an array.",
                "First line: N. Second line: N integers.",
                "Sum of the N integers.",
                "1 ≤ N ≤ 1000, |Ai| ≤ 10^6",
                List.of(tc("3\n1 2 3", "6"), tc("1\n5", "5")),
                List.of(tc("4\n10 -2 3 1", "12"), tc("5\n0 0 0 0 0", "0"), tc("2\n-5 -5", "-10"))));

        // 32
        list.add(p("Array Maximum", Difficulty.EASY, "Arrays",
                "Find the maximum element in an array.",
                "First line: N. Second line: N integers.",
                "Maximum value.",
                "1 ≤ N ≤ 1000",
                List.of(tc("4\n1 8 3 2", "8"), tc("2\n-1 -5", "-1")),
                List.of(tc("3\n7 7 7", "7"), tc("5\n0 1 2 3 4", "4"), tc("1\n42", "42"))));

        // 33
        list.add(p("Array Minimum", Difficulty.EASY, "Arrays",
                "Find the minimum element in an array.",
                "First line: N. Second line: N integers.",
                "Minimum value.",
                "1 ≤ N ≤ 1000",
                List.of(tc("4\n1 8 3 2", "1"), tc("3\n5 5 5", "5")),
                List.of(tc("2\n-3 0", "-3"), tc("5\n9 1 4 2 8", "1"), tc("1\n0", "0"))));

        // 34
        list.add(p("Count Evens in Array", Difficulty.EASY, "Arrays",
                "Count how many even numbers are in the array.",
                "First line: N. Second line: N integers.",
                "Count of even numbers.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5\n1 2 3 4 5", "2"), tc("3\n2 4 6", "3")),
                List.of(tc("4\n1 3 5 7", "0"), tc("2\n0 1", "1"), tc("1\n8", "1"))));

        // 35
        list.add(p("Count Odds in Array", Difficulty.EASY, "Arrays",
                "Count how many odd numbers are in the array.",
                "First line: N. Second line: N integers.",
                "Count of odd numbers.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5\n1 2 3 4 5", "3"), tc("3\n2 4 6", "0")),
                List.of(tc("4\n1 3 5 7", "4"), tc("2\n0 1", "1"), tc("1\n9", "1"))));

        // 36
        list.add(p("Linear Search", Difficulty.EASY, "Arrays,Searching",
                "Find the 0-based index of X in the array, or -1 if not found. Report the first occurrence.",
                "First line: N X. Second line: N integers.",
                "Index of X or -1.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5 3\n1 2 3 4 5", "2"), tc("3 9\n1 2 3", "-1")),
                List.of(tc("4 1\n1 1 1 1", "0"), tc("2 7\n7 8", "0"), tc("3 8\n7 8 9", "1"))));

        // 37
        list.add(p("Count Occurrences", Difficulty.EASY, "Arrays,Hashing",
                "Count occurrences of X in the array.",
                "First line: N X. Second line: N integers.",
                "Frequency of X.",
                "1 ≤ N ≤ 1000",
                List.of(tc("6 2\n1 2 2 3 2 4", "3"), tc("3 5\n1 2 3", "0")),
                List.of(tc("4 1\n1 1 1 1", "4"), tc("5 0\n0 1 0 2 0", "3"), tc("1 9\n9", "1"))));

        // 38
        list.add(p("Second Largest", Difficulty.MEDIUM, "Arrays",
                "Find the second largest distinct value in the array. It is guaranteed to exist.",
                "First line: N (N ≥ 2). Second line: N integers with at least two distinct values.",
                "Second largest distinct number.",
                "2 ≤ N ≤ 1000",
                List.of(tc("5\n1 5 2 5 3", "3"), tc("3\n10 20 30", "20")),
                List.of(tc("4\n4 4 3 2", "3"), tc("2\n1 2", "1"), tc("6\n9 8 7 9 6 8", "8"))));

        // 39
        list.add(p("Average of Array", Difficulty.EASY, "Arrays,Math",
                "Print the floor of the average of N integers (integer division of sum by N).",
                "First line: N. Second line: N integers.",
                "Floor average.",
                "1 ≤ N ≤ 1000, |Ai| ≤ 10^6",
                List.of(tc("3\n1 2 3", "2"), tc("4\n10 10 10 10", "10")),
                List.of(tc("2\n5 6", "5"), tc("5\n1 1 1 1 1", "1"), tc("3\n0 0 2", "0"))));

        // 40
        list.add(p("Prefix Sum of Last", Difficulty.EASY, "Arrays,Prefix Sum",
                "Print the sum of the entire array (prefix sum up to last index).",
                "First line: N. Second line: N integers.",
                "Total sum.",
                "1 ≤ N ≤ 1000",
                List.of(tc("4\n1 2 3 4", "10"), tc("2\n5 5", "10")),
                List.of(tc("1\n7", "7"), tc("3\n-1 2 -3", "-2"), tc("5\n1 1 1 1 1", "5"))));

        // 41
        list.add(p("Running Maximum", Difficulty.EASY, "Arrays",
                "Print the maximum of the array (same as array max — practice reading arrays).",
                "First line: N. Second line: N integers.",
                "Running max = max element.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5\n2 1 5 3 4", "5"), tc("3\n9 9 1", "9")),
                List.of(tc("4\n-1 -2 -3 -4", "-1"), tc("2\n0 0", "0"), tc("1\n100", "100"))));

        // 42
        list.add(p("Missing Number", Difficulty.MEDIUM, "Arrays,Math",
                "Array contains N-1 distinct numbers from 1 to N. Find the missing one.",
                "First line: N. Second line: N-1 distinct integers in 1..N.",
                "The missing number.",
                "2 ≤ N ≤ 1000",
                List.of(tc("5\n1 2 4 5", "3"), tc("3\n1 3", "2")),
                List.of(tc("4\n2 3 4", "1"), tc("6\n1 2 3 4 5", "6"), tc("2\n2", "1"))));

        // 43
        list.add(p("Has Duplicate", Difficulty.EASY, "Arrays,Hashing",
                "Check if the array has any duplicate values.",
                "First line: N. Second line: N integers.",
                "\"Yes\" if any value appears more than once, else \"No\".",
                "1 ≤ N ≤ 1000",
                List.of(tc("4\n1 2 3 2", "Yes"), tc("3\n1 2 3", "No")),
                List.of(tc("1\n1", "No"), tc("5\n5 5 5 5 5", "Yes"), tc("4\n1 2 3 4", "No"))));

        // 44
        list.add(p("Pair Sum Exists", Difficulty.MEDIUM, "Arrays,Hashing,Two Pointers",
                "Check if any two distinct indices have values summing to Target.",
                "First line: N Target. Second line: N integers.",
                "\"Yes\" or \"No\".",
                "2 ≤ N ≤ 1000",
                List.of(tc("4 9\n2 7 11 15", "Yes"), tc("3 6\n1 2 3", "No")),
                List.of(tc("5 10\n1 2 3 4 6", "Yes"), tc("2 3\n1 2", "Yes"), tc("4 100\n1 2 3 4", "No"))));

        // 45
        list.add(p("Count Pairs With Sum", Difficulty.MEDIUM, "Arrays,Hashing",
                "Count unordered pairs (i<j) with A[i]+A[j]=Target.",
                "First line: N Target. Second line: N integers.",
                "Number of pairs.",
                "2 ≤ N ≤ 500",
                List.of(tc("4 6\n1 5 3 3", "3"), tc("3 5\n1 2 3", "1")),
                List.of(tc("5 4\n1 1 1 1 1", "0"), tc("2 3\n1 2", "1"), tc("4 0\n1 -1 2 -2", "2"))));

        // 46
        list.add(p("Sort Three Numbers", Difficulty.EASY, "Sorting",
                "Print three integers in non-decreasing order separated by spaces.",
                "Three integers A B C.",
                "Sorted A B C.",
                "−10^9 ≤ values ≤ 10^9",
                List.of(tc("3 1 2", "1 2 3"), tc("5 5 1", "1 5 5")),
                List.of(tc("9 8 7", "7 8 9"), tc("0 0 0", "0 0 0"), tc("-1 2 -3", "-3 -1 2"))));

        // 47
        list.add(p("Sort Array Ascending", Difficulty.EASY, "Sorting,Arrays",
                "Sort the array in non-decreasing order and print space-separated.",
                "First line: N. Second line: N integers.",
                "Sorted array on one line.",
                "1 ≤ N ≤ 1000",
                List.of(tc("4\n4 1 3 2", "1 2 3 4"), tc("3\n5 5 1", "1 5 5")),
                List.of(tc("1\n7", "7"), tc("5\n9 8 7 6 5", "5 6 7 8 9"), tc("2\n-1 0", "-1 0"))));

        // 48
        list.add(p("Binary Search Found", Difficulty.MEDIUM, "Searching,Binary Search",
                "Array is sorted ascending. Print 1 if X is present else 0.",
                "First line: N X. Second line: N sorted integers.",
                "1 or 0.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5 3\n1 2 3 4 5", "1"), tc("4 6\n1 2 3 5", "0")),
                List.of(tc("3 1\n1 2 3", "1"), tc("3 3\n1 2 3", "1"), tc("2 4\n1 2", "0"))));

        // 49
        list.add(p("Lower Bound Index", Difficulty.MEDIUM, "Binary Search",
                "Sorted array. Print the first index (0-based) where A[i] ≥ X, or N if none.",
                "First line: N X. Second line: N sorted integers.",
                "Lower bound index.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5 3\n1 2 3 3 5", "2"), tc("4 6\n1 2 3 5", "4")),
                List.of(tc("3 0\n1 2 3", "0"), tc("3 2\n1 2 3", "1"), tc("2 10\n1 2", "2"))));

        // 50
        list.add(p("Valid Parentheses", Difficulty.MEDIUM, "Stack,Strings",
                "Check if a string of brackets ()[]{} is valid.",
                "A single string S consisting of brackets only.",
                "\"Yes\" or \"No\".",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("()[]{}", "Yes"), tc("(]", "No")),
                List.of(tc("([{}])", "Yes"), tc("(((", "No"), tc("", "Yes".equals("") ? "Yes" : "Yes"))));
        // fix empty string case - use "()"
        list.set(list.size() - 1, p("Valid Parentheses", Difficulty.MEDIUM, "Stack,Strings",
                "Check if a string of brackets ()[]{} is valid.",
                "A single string S consisting of brackets only.",
                "\"Yes\" or \"No\".",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("()[]{}", "Yes"), tc("(]", "No")),
                List.of(tc("([{}])", "Yes"), tc("(((", "No"), tc("{[]}", "Yes"))));

        // 51
        list.add(p("Balanced Brackets Only Parentheses", Difficulty.EASY, "Stack",
                "Check if parentheses string with only '(' and ')' is balanced.",
                "A single string S of ( and ).",
                "\"Yes\" or \"No\".",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("()()", "Yes"), tc("(()", "No")),
                List.of(tc("(())", "Yes"), tc(")(", "No"), tc("()", "Yes"))));

        // 52
        list.add(p("Remove Adjacent Duplicates Length", Difficulty.MEDIUM, "Stack,Strings",
                "Repeatedly remove adjacent duplicate characters until none remain. Print final length.",
                "A single string S of lowercase letters.",
                "Length after removals.",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("abbaca", "2"), tc("azxxzy", "2")),
                List.of(tc("aaaa", "0"), tc("abc", "3"), tc("abba", "0"))));

        // 53
        list.add(p("Next Greater to Right Count", Difficulty.MEDIUM, "Stack,Arrays",
                "For each element, check if a greater element exists to its right. Print how many elements have a next greater.",
                "First line: N. Second line: N integers.",
                "Count of elements that have a strictly greater element somewhere to the right.",
                "1 ≤ N ≤ 1000",
                List.of(tc("4\n2 1 3 0", "2"), tc("3\n3 2 1", "0")),
                List.of(tc("1\n5", "0"), tc("5\n1 2 3 4 5", "4"), tc("4\n5 4 3 6", "3"))));

        // 54
        list.add(p("Stock Max Profit", Difficulty.MEDIUM, "Arrays,Greedy",
                "Prices for N days. Buy once and sell once later. Max profit (0 if none).",
                "First line: N. Second line: N prices.",
                "Maximum profit.",
                "1 ≤ N ≤ 1000",
                List.of(tc("6\n7 1 5 3 6 4", "5"), tc("5\n7 6 4 3 1", "0")),
                List.of(tc("2\n1 100", "99"), tc("3\n2 2 2", "0"), tc("4\n3 2 6 1", "4"))));

        // 55
        list.add(p("Max Subarray Sum (Kadane)", Difficulty.MEDIUM, "Arrays,DP",
                "Maximum contiguous subarray sum (Kadane). Array has at least one positive number.",
                "First line: N. Second line: N integers.",
                "Maximum subarray sum.",
                "1 ≤ N ≤ 1000",
                List.of(tc("9\n-2 1 -3 4 -1 2 1 -5 4", "6"), tc("3\n1 2 3", "6")),
                List.of(tc("1\n5", "5"), tc("5\n-1 2 3 -2 5", "8"), tc("4\n1 -1 1 -1", "1"))));

        // 56
        list.add(p("Climbing Stairs", Difficulty.EASY, "DP",
                "You can climb 1 or 2 steps. Number of distinct ways to reach step N.",
                "A single integer N.",
                "Number of ways.",
                "1 ≤ N ≤ 40",
                List.of(tc("2", "2"), tc("3", "3")),
                List.of(tc("1", "1"), tc("5", "8"), tc("10", "89"))));

        // 57
        list.add(p("House Robber", Difficulty.MEDIUM, "DP,Arrays",
                "Rob houses in a line without robbing two adjacent. Max money.",
                "First line: N. Second line: N non-negative integers.",
                "Maximum amount.",
                "1 ≤ N ≤ 100",
                List.of(tc("4\n1 2 3 1", "4"), tc("5\n2 7 9 3 1", "12")),
                List.of(tc("1\n10", "10"), tc("2\n1 2", "2"), tc("3\n2 1 1", "3"))));

        // 58
        list.add(p("Fibonacci DP Value", Difficulty.EASY, "DP",
                "Same as Nth Fibonacci with F(1)=1,F(2)=1.",
                "A single integer N.",
                "F(N).",
                "1 ≤ N ≤ 40",
                List.of(tc("8", "21"), tc("4", "3")),
                List.of(tc("15", "610"), tc("12", "144"), tc("9", "34"))));

        // 59
        list.add(p("Coin Change Ways (1,2,5)", Difficulty.MEDIUM, "DP",
                "Number of ways to make amount A using unlimited coins of 1, 2, and 5 (order does not matter).",
                "A single integer A.",
                "Number of combinations.",
                "0 ≤ A ≤ 50",
                List.of(tc("5", "4"), tc("3", "2")),
                List.of(tc("0", "1"), tc("4", "3"), tc("10", "10"))));

        // 60
        list.add(p("Unique Paths Grid", Difficulty.MEDIUM, "DP",
                "m x n grid, move only right or down from top-left to bottom-right. Number of unique paths.",
                "Two integers M N.",
                "Number of paths.",
                "1 ≤ M,N ≤ 10",
                List.of(tc("3 7", "28"), tc("3 2", "3")),
                List.of(tc("1 1", "1"), tc("2 2", "2"), tc("3 3", "6"))));

        // 61
        list.add(p("Anagram Check", Difficulty.EASY, "Strings,Hashing",
                "Check if two strings are anagrams (same multiset of characters).",
                "Two lines: string A then string B (lowercase only).",
                "\"Yes\" or \"No\".",
                "1 ≤ |A|,|B| ≤ 1000",
                List.of(tc("listen\nsilent", "Yes"), tc("hello\nworld", "No")),
                List.of(tc("a\na", "Yes"), tc("abc\nab", "No"), tc("aabb\nbaba", "Yes"))));

        // 62
        list.add(p("First Unique Character Index", Difficulty.MEDIUM, "Strings,Hashing",
                "Return 0-based index of first non-repeating character in S, or -1.",
                "A single lowercase string S.",
                "Index or -1.",
                "1 ≤ |S| ≤ 1000",
                List.of(tc("leetcode", "0"), tc("loveleetcode", "2")),
                List.of(tc("aabb", "-1"), tc("abcab", "2"), tc("z", "0"))));

        // 63
        list.add(p("Hamming Distance", Difficulty.EASY, "Bit Manipulation",
                "Hamming distance between two non-negative integers (different bits in binary).",
                "Two integers X Y.",
                "Hamming distance.",
                "0 ≤ X,Y ≤ 10^9",
                List.of(tc("1 4", "2"), tc("3 1", "1")),
                List.of(tc("0 0", "0"), tc("7 0", "3"), tc("15 8", "3"))));

        // 64
        list.add(p("Count Set Bits", Difficulty.EASY, "Bit Manipulation",
                "Count 1-bits in binary representation of N.",
                "A single non-negative integer N.",
                "Popcount of N.",
                "0 ≤ N ≤ 10^9",
                List.of(tc("5", "2"), tc("7", "3")),
                List.of(tc("0", "0"), tc("8", "1"), tc("255", "8"))));

        // 65
        list.add(p("Power of Two", Difficulty.EASY, "Bit Manipulation",
                "Check if N is a power of two (N > 0).",
                "A single integer N.",
                "\"Yes\" or \"No\".",
                "−10^9 ≤ N ≤ 10^9",
                List.of(tc("16", "Yes"), tc("3", "No")),
                List.of(tc("1", "Yes"), tc("0", "No"), tc("1024", "Yes"))));

        // 66
        list.add(p("Binary to Decimal", Difficulty.EASY, "Math,Strings",
                "Convert a binary string to decimal integer.",
                "A binary string S (only 0/1).",
                "Decimal value.",
                "1 ≤ |S| ≤ 31",
                List.of(tc("1010", "10"), tc("1", "1")),
                List.of(tc("0", "0"), tc("1111", "15"), tc("100000", "32"))));

        // 67
        list.add(p("Decimal to Binary", Difficulty.EASY, "Math",
                "Convert non-negative decimal N to binary without leading zeros (except 0).",
                "A single integer N.",
                "Binary representation.",
                "0 ≤ N ≤ 10^9",
                List.of(tc("10", "1010"), tc("0", "0")),
                List.of(tc("1", "1"), tc("15", "1111"), tc("32", "100000"))));

        // 68
        list.add(p("Matrix Sum", Difficulty.EASY, "Matrix",
                "Sum all elements of an N x M matrix.",
                "First line: N M. Next N lines: M integers each.",
                "Total sum.",
                "1 ≤ N,M ≤ 50",
                List.of(tc("2 2\n1 2\n3 4", "10"), tc("1 3\n5 5 5", "15")),
                List.of(tc("3 1\n1\n2\n3", "6"), tc("2 3\n1 1 1\n1 1 1", "6"), tc("1 1\n7", "7"))));

        // 69
        list.add(p("Main Diagonal Sum", Difficulty.EASY, "Matrix",
                "Sum of main diagonal of an N x N matrix.",
                "First line: N. Next N lines: N integers.",
                "Diagonal sum A[i][i].",
                "1 ≤ N ≤ 50",
                List.of(tc("3\n1 2 3\n4 5 6\n7 8 9", "15"), tc("2\n1 0\n0 1", "2")),
                List.of(tc("1\n5", "5"), tc("3\n2 0 0\n0 2 0\n0 0 2", "6"), tc("2\n9 1\n1 8", "17"))));

        // 70
        list.add(p("Transpose Matrix Print", Difficulty.MEDIUM, "Matrix",
                "Print the transpose of an N x M matrix. Each row of transpose on its own line, values space-separated.",
                "First line: N M. Next N lines: M integers.",
                "M lines with N integers each.",
                "1 ≤ N,M ≤ 20",
                List.of(tc("2 3\n1 2 3\n4 5 6", "1 4\n2 5\n3 6"),
                        tc("1 2\n7 8", "7\n8")),
                List.of(tc("2 2\n1 2\n3 4", "1 3\n2 4"),
                        tc("3 1\n1\n2\n3", "1 2 3"),
                        tc("1 1\n9", "9"))));

        // 71
        list.add(p("Row Maximums Sum", Difficulty.EASY, "Matrix",
                "For each row find max, then sum those maxima.",
                "First line: N M. Next N lines: M integers.",
                "Sum of row maxima.",
                "1 ≤ N,M ≤ 50",
                List.of(tc("2 3\n1 5 3\n4 2 6", "11"), tc("1 4\n1 2 3 4", "4")),
                List.of(tc("3 2\n1 2\n3 0\n-1 5", "10"), tc("2 2\n0 0\n0 0", "0"), tc("1 1\n8", "8"))));

        // 72
        list.add(p("Majority Element", Difficulty.MEDIUM, "Arrays,Hashing",
                "Find the majority element (appears more than N/2 times). It always exists.",
                "First line: N. Second line: N integers.",
                "The majority element.",
                "1 ≤ N ≤ 1000, N odd for simplicity",
                List.of(tc("3\n3 2 3", "3"), tc("7\n2 2 1 1 1 2 2", "2")),
                List.of(tc("1\n5", "5"), tc("5\n1 1 1 2 3", "1"), tc("5\n9 9 8 9 7", "9"))));

        // 73
        list.add(p("Move Zeros Count NonZero", Difficulty.EASY, "Arrays,Two Pointers",
                "Count how many non-zero elements are in the array.",
                "First line: N. Second line: N integers.",
                "Count of non-zeros.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5\n0 1 0 3 12", "3"), tc("3\n0 0 0", "0")),
                List.of(tc("4\n1 2 3 4", "4"), tc("2\n0 5", "1"), tc("1\n0", "0"))));

        // 74
        list.add(p("Product of Array Except Self Sum Check", Difficulty.MEDIUM, "Arrays",
                "Print the product of all array elements (guaranteed to fit in 64-bit signed).",
                "First line: N. Second line: N integers.",
                "Product of all elements.",
                "1 ≤ N ≤ 20, |Ai| ≤ 20",
                List.of(tc("4\n1 2 3 4", "24"), tc("3\n2 2 2", "8")),
                List.of(tc("1\n7", "7"), tc("2\n5 -2", "-10"), tc("5\n1 1 1 1 1", "1"))));

        // 75
        list.add(p("Happy Number Steps", Difficulty.MEDIUM, "Math,Hashing",
                "A happy number ends at 1 by repeatedly replacing with sum of squares of digits. Print \"Yes\" if happy else \"No\".",
                "A single positive integer N.",
                "\"Yes\" or \"No\".",
                "1 ≤ N ≤ 1000",
                List.of(tc("19", "Yes"), tc("2", "No")),
                List.of(tc("1", "Yes"), tc("7", "Yes"), tc("4", "No"))));

        // 76
        list.add(p("Single Number XOR", Difficulty.MEDIUM, "Bit Manipulation,Arrays",
                "Every element appears twice except one. Find the single number.",
                "First line: N (odd). Second line: N integers.",
                "The single number.",
                "1 ≤ N ≤ 1001, N odd",
                List.of(tc("5\n4 1 2 1 2", "4"), tc("3\n2 2 1", "1")),
                List.of(tc("1\n9", "9"), tc("7\n5 3 5 3 7 7 8", "8"), tc("3\n0 1 0", "1"))));

        // 77
        list.add(p("Intersection Size", Difficulty.MEDIUM, "Hashing,Arrays",
                "Count distinct numbers that appear in both arrays.",
                "First line: N M. Second line: N ints. Third line: M ints.",
                "Size of intersection of sets.",
                "1 ≤ N,M ≤ 500",
                List.of(tc("3 4\n1 2 3\n2 3 4 5", "2"), tc("2 2\n1 1\n1 1", "1")),
                List.of(tc("3 3\n1 2 3\n4 5 6", "0"), tc("4 3\n1 2 2 3\n2 3 3", "2"), tc("1 1\n7\n7", "1"))));

        // 78
        list.add(p("Union Size", Difficulty.MEDIUM, "Hashing,Arrays",
                "Count distinct numbers appearing in either array.",
                "First line: N M. Second line: N ints. Third line: M ints.",
                "Size of union of sets.",
                "1 ≤ N,M ≤ 500",
                List.of(tc("3 4\n1 2 3\n2 3 4 5", "5"), tc("2 2\n1 1\n1 1", "1")),
                List.of(tc("3 3\n1 2 3\n4 5 6", "6"), tc("2 3\n1 2\n2 3 4", "4"), tc("1 1\n5\n6", "2"))));

        // 79
        list.add(p("Is Subsequence", Difficulty.MEDIUM, "Two Pointers,Strings",
                "Check if string A is a subsequence of string B.",
                "Two lines: A then B (lowercase).",
                "\"Yes\" or \"No\".",
                "1 ≤ |A|,|B| ≤ 1000",
                List.of(tc("abc\nahbgdc", "Yes"), tc("axc\nahbgdc", "No")),
                List.of(tc("a\na", "Yes"), tc("abc\nabc", "Yes"), tc("aaa\naa", "No"))));

        // 80
        list.add(p("Longest Common Prefix Length", Difficulty.MEDIUM, "Strings",
                "Given N strings, print the length of their longest common prefix.",
                "First line: N. Next N lines: strings.",
                "LCP length.",
                "1 ≤ N ≤ 50, 1 ≤ |Si| ≤ 100",
                List.of(tc("3\nflower\nflow\nflight", "2"), tc("2\ndog\nracecar", "0")),
                List.of(tc("2\ninterspecies\ninterstellar", "6"), tc("1\nhello", "5"), tc("3\naa\naab\naac", "2"))));

        // 81
        list.add(p("Ransom Note", Difficulty.EASY, "Hashing,Strings",
                "Can magazine letters form the ransom note? (lowercase only).",
                "Two lines: note then magazine.",
                "\"Yes\" or \"No\".",
                "1 ≤ lengths ≤ 1000",
                List.of(tc("a\nb", "No"), tc("aa\naab", "Yes")),
                List.of(tc("abc\nabc", "Yes"), tc("aab\nab", "No"), tc("fff\nff", "No"))));

        // 82
        list.add(p("Valid Anagram Sorted", Difficulty.EASY, "Strings",
                "Same as anagram check — print Yes/No for two lowercase strings.",
                "Two lines: A then B.",
                "\"Yes\" or \"No\".",
                "1 ≤ |A|,|B| ≤ 1000",
                List.of(tc("anagram\nnagaram", "Yes"), tc("rat\ncar", "No")),
                List.of(tc("ab\nba", "Yes"), tc("a\nb", "No"), tc("abc\ncba", "Yes"))));

        // 83
        list.add(p("Jewels and Stones", Difficulty.EASY, "Hashing,Strings",
                "Count how many stones are also jewels. Characters are case-sensitive.",
                "Two lines: jewels then stones.",
                "Count.",
                "1 ≤ lengths ≤ 50",
                List.of(tc("aA\naAAbbbb", "3"), tc("z\nZZ", "0")),
                List.of(tc("abc\nabcabc", "6"), tc("A\naAa", "2"), tc("xyz\nxxx", "3"))));

        // 84
        list.add(p("FizzBuzz Count", Difficulty.EASY, "Math,Simulation",
                "From 1 to N, count how many numbers are divisible by 3 or 5 (or both).",
                "A single integer N.",
                "Count.",
                "1 ≤ N ≤ 10000",
                List.of(tc("15", "7"), tc("3", "1")),
                List.of(tc("1", "0"), tc("10", "5"), tc("20", "9"))));

        // 85
        list.add(p("Armstrong Number 3-digit", Difficulty.EASY, "Math",
                "Check if a 3-digit number equals sum of cubes of its digits.",
                "A 3-digit integer N.",
                "\"Yes\" or \"No\".",
                "100 ≤ N ≤ 999",
                List.of(tc("153", "Yes"), tc("123", "No")),
                List.of(tc("370", "Yes"), tc("371", "Yes"), tc("999", "No"))));

        // 86
        list.add(p("Perfect Number", Difficulty.MEDIUM, "Math",
                "Check if N is perfect (sum of proper divisors equals N).",
                "A single integer N.",
                "\"Yes\" or \"No\".",
                "1 ≤ N ≤ 10000",
                List.of(tc("28", "Yes"), tc("7", "No")),
                List.of(tc("6", "Yes"), tc("1", "No"), tc("496", "Yes"))));

        // 87
        list.add(p("Sum of Primes Up To N", Difficulty.MEDIUM, "Number Theory",
                "Sum all prime numbers ≤ N.",
                "A single integer N.",
                "Sum of primes.",
                "1 ≤ N ≤ 1000",
                List.of(tc("10", "17"), tc("1", "0")),
                List.of(tc("2", "2"), tc("20", "77"), tc("5", "10"))));

        // 88
        list.add(p("Nth Prime", Difficulty.MEDIUM, "Number Theory",
                "Print the N-th prime number (1-based: 1st prime is 2).",
                "A single integer N.",
                "The N-th prime.",
                "1 ≤ N ≤ 200",
                List.of(tc("1", "2"), tc("6", "13")),
                List.of(tc("10", "29"), tc("25", "97"), tc("5", "11"))));

        // 89
        list.add(p("Collatz Steps", Difficulty.EASY, "Math,Simulation",
                "Collatz: if even N/2 else 3N+1. Count steps to reach 1 from N.",
                "A single integer N ≥ 1.",
                "Number of steps.",
                "1 ≤ N ≤ 10000",
                List.of(tc("1", "0"), tc("6", "8")),
                List.of(tc("3", "7"), tc("10", "6"), tc("7", "16"))));

        // 90
        list.add(p("Digital Root", Difficulty.EASY, "Math",
                "Repeatedly sum digits until a single digit remains.",
                "A single non-negative integer N.",
                "Digital root.",
                "0 ≤ N ≤ 10^15",
                List.of(tc("38", "2"), tc("0", "0")),
                List.of(tc("9", "9"), tc("99", "9"), tc("12345", "6"))));

        // 91
        list.add(p("Triangle Type", Difficulty.EASY, "Math,Conditionals",
                "Given sides A B C that form a triangle, print Equilateral, Isosceles, or Scalene.",
                "Three positive integers A B C that form a valid triangle.",
                "Triangle type.",
                "1 ≤ A,B,C ≤ 1000",
                List.of(tc("3 3 3", "Equilateral"), tc("3 4 5", "Scalene")),
                List.of(tc("5 5 3", "Isosceles"), tc("2 2 2", "Equilateral"), tc("6 6 8", "Isosceles"))));

        // 92
        list.add(p("Valid Triangle", Difficulty.EASY, "Math",
                "Check if sides A B C can form a triangle (strict inequality).",
                "Three positive integers A B C.",
                "\"Yes\" or \"No\".",
                "1 ≤ A,B,C ≤ 1000",
                List.of(tc("3 4 5", "Yes"), tc("1 2 3", "No")),
                List.of(tc("5 5 5", "Yes"), tc("1 1 2", "No"), tc("10 6 5", "Yes"))));

        // 93
        list.add(p("Distance Squared", Difficulty.EASY, "Math,Geometry",
                "Print squared Euclidean distance between points (x1,y1) and (x2,y2) to avoid floats.",
                "Four integers x1 y1 x2 y2.",
                "(x1-x2)^2 + (y1-y2)^2.",
                "−1000 ≤ coords ≤ 1000",
                List.of(tc("0 0 3 4", "25"), tc("1 1 1 1", "0")),
                List.of(tc("0 0 1 0", "1"), tc("-1 -1 1 1", "8"), tc("2 3 5 7", "25"))));

        // 94
        list.add(p("Rectangle Area", Difficulty.EASY, "Math",
                "Area of rectangle with sides L and W.",
                "Two positive integers L W.",
                "L * W.",
                "1 ≤ L,W ≤ 10000",
                List.of(tc("3 4", "12"), tc("5 5", "25")),
                List.of(tc("1 100", "100"), tc("10 20", "200"), tc("7 8", "56"))));

        // 95
        list.add(p("Perimeter of Rectangle", Difficulty.EASY, "Math",
                "Perimeter of rectangle: 2*(L+W).",
                "Two positive integers L W.",
                "Perimeter.",
                "1 ≤ L,W ≤ 10000",
                List.of(tc("3 4", "14"), tc("5 5", "20")),
                List.of(tc("1 1", "4"), tc("10 2", "24"), tc("8 3", "22"))));

        // 96
        list.add(p("Days to Weeks and Days", Difficulty.EASY, "Math",
                "Convert D days into weeks and remaining days. Print: W R",
                "A single integer D.",
                "Two integers: weeks and leftover days.",
                "0 ≤ D ≤ 10000",
                List.of(tc("10", "1 3"), tc("7", "1 0")),
                List.of(tc("0", "0 0"), tc("15", "2 1"), tc("100", "14 2"))));

        // 97
        list.add(p("Seconds to HH MM SS", Difficulty.MEDIUM, "Math",
                "Convert total seconds S to hours minutes seconds. Print H M S.",
                "A single integer S.",
                "Three integers hours minutes seconds.",
                "0 ≤ S ≤ 10^7",
                List.of(tc("3661", "1 1 1"), tc("60", "0 1 0")),
                List.of(tc("0", "0 0 0"), tc("3599", "0 59 59"), tc("7200", "2 0 0"))));

        // 98
        list.add(p("Modular Exponentiation", Difficulty.MEDIUM, "Math",
                "Compute (A^B) mod M.",
                "Three integers A B M.",
                "(A^B) mod M.",
                "0 ≤ A ≤ 10^6, 0 ≤ B ≤ 10^6, 1 ≤ M ≤ 10^6",
                List.of(tc("2 10 1000", "24"), tc("3 5 7", "5")),
                List.of(tc("5 0 7", "1"), tc("10 3 6", "4"), tc("2 10 100", "24"))));
        // 2^10=1024, 1024%1000=24, 1024%100=24 — ok

        // 99
        list.add(p("Kth Largest in Array", Difficulty.MEDIUM, "Sorting,Arrays",
                "Find the K-th largest element (1-based: K=1 is maximum).",
                "First line: N K. Second line: N distinct integers.",
                "K-th largest value.",
                "1 ≤ K ≤ N ≤ 1000",
                List.of(tc("6 2\n3 2 1 5 6 4", "5"), tc("4 1\n1 2 3 4", "4")),
                List.of(tc("5 5\n5 4 3 2 1", "1"), tc("3 2\n10 20 30", "20"), tc("2 2\n7 9", "7"))));

        // 100
        list.add(p("Rotate Array Left by One", Difficulty.EASY, "Arrays",
                "Rotate array left by one position and print space-separated.",
                "First line: N. Second line: N integers.",
                "Rotated array.",
                "1 ≤ N ≤ 1000",
                List.of(tc("5\n1 2 3 4 5", "2 3 4 5 1"), tc("1\n9", "9")),
                List.of(tc("4\n10 20 30 40", "20 30 40 10"),
                        tc("3\n1 1 1", "1 1 1"),
                        tc("2\n5 6", "6 5"))));

        if (list.size() != TARGET) {
            throw new IllegalStateException("Expected " + TARGET + " problems, got " + list.size());
        }
        return list;
    }

    private static Seed p(
            String title,
            Difficulty difficulty,
            String topics,
            String description,
            String inputFormat,
            String outputFormat,
            String constraints,
            List<TC> samples,
            List<TC> hidden) {
        return new Seed(title, difficulty, topics, description, inputFormat, outputFormat, constraints, samples, hidden);
    }

    private static TC tc(String input, String output) {
        return new TC(input, output);
    }

    private record TC(String input, String output) {
    }

    private record Seed(
            String title,
            Difficulty difficulty,
            String topics,
            String description,
            String inputFormat,
            String outputFormat,
            String constraints,
            List<TC> samples,
            List<TC> hidden) {
    }
}
