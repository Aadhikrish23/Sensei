import type { Lesson } from "../lesson.types.js";
import { LESSONS_A } from "./lessons/partA.js";
import { LESSONS_B } from "./lessons/partB.js";
import { LESSONS_C } from "./lessons/partC.js";
import { LESSONS_D } from "./lessons/partD.js";

// One lesson per group, written for Sensei. A group without an entry here has
// no lesson or quiz yet, only its problems. tests/dsa.test.ts checks every
// quiz answer points at a real option.

const WRITTEN: Record<string, Lesson> = {
  "arrays-hashing": {
    title: "Arrays & Hashing",
    minutes: 9,
    intro:
      "A hash map or set answers 'have I seen this before?' in one step. Many problems that look like they need two loops need only one loop and a map.",
    blocks: [
      { t: "h", text: "How it is built: two numbers that add up to 9" },
      {
        t: "p",
        text: "Checking every pair takes n\u00b2 steps. Instead, walk the array once. For each number, work out which number would complete the pair, and ask the map whether you have already seen it. Step through the example.",
      },
      {
        t: "trace",
        label: "Array 4, 2, 7, 1 and target 9",
        values: [4, 2, 7, 1],
        steps: [
          {
            pointers: { i: 0 },
            window: [0, 0],
            text: "4 needs a 5. The map is empty, so no. Store 4 at index 0.",
          },
          {
            pointers: { i: 1 },
            window: [0, 1],
            text: "2 needs a 7. The map holds only 4, so no. Store 2 at index 1.",
          },
          {
            pointers: { i: 2 },
            window: [0, 2],
            hit: [1, 2],
            text: "7 needs a 2, and the map has 2 at index 1. Answer: indices 1 and 2.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def two_sum(nums, target):\n    seen = {}                    # value -> index\n    for i, n in enumerate(nums):\n        need = target - n\n        if need in seen:         # check before storing n\n            return [seen[need], i]\n        seen[n] = i\n    return []",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "A hash map finds a key in one step on average, whatever its size. You trade memory for time: the map costs O(n) space, and every 'have I seen this?' question stops costing a loop.",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "You keep asking 'have I seen this value before?'",
          "You need to count how many times each value appears.",
          "You need to group items that share something, like the same letters.",
          "A pair or range is complete once you know one number you could look up.",
        ],
      },
      { t: "h", text: "Three shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "A set",
            text: "Just 'seen or not'. Example: Contains Duplicate.",
          },
          {
            title: "A count map",
            text: "Value to how often. Example: Valid Anagram, Top K Frequent Elements.",
          },
          {
            title: "A map by key",
            text: "Group by a key you compute, such as the sorted letters. Example: Group Anagrams.",
          },
        ],
      },
      { t: "h", text: "Prefix sums: totals you prepare once" },
      {
        t: "p",
        text: "If the array does not change and you need many range sums, add up once and answer each range with a subtraction. 'Subarray Sum Equals K' combines this with a map of the prefix sums you have seen.",
      },
      {
        t: "code",
        lang: "python",
        text: "prefix = [0]\nfor n in nums:\n    prefix.append(prefix[-1] + n)\n# the sum of nums[i:j] is prefix[j] - prefix[i]",
      },
      {
        t: "table",
        caption: "What it costs, for Two Sum",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Check every pair", "O(n\u00b2)", "O(1)"],
          ["Sort, then two pointers", "O(n log n)", "O(n), to keep the original places"],
          ["Hash map", "O(n)", "O(n)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Storing the current number before checking, so it pairs with itself.",
          "Using a list to test membership: that is a loop each time.",
          "Using a list as a dictionary key. In Python use a tuple.",
          "Forgetting that equal numbers can repeat, so a map by value must keep counts or indices.",
        ],
      },
    ],
    quiz: [
      {
        q: "What is the average time to look up a key in a hash map?",
        options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        answer: 0,
        why: "The key is hashed to a bucket directly, so the cost does not grow with the size of the map.",
      },
      {
        q: "In Two Sum with a map, why check for the complement before storing the current number?",
        options: [
          "Storing first is slower.",
          "Otherwise a number could be paired with itself.",
          "The map cannot hold a number until its partner has been seen.",
          "It lets you return the indices in order.",
        ],
        answer: 1,
        why: "With a target of 10 and the number 5, storing 5 first would find 5 as its own partner, even if 5 appears once.",
      },
      {
        q: "Which key puts every anagram of a word in the same group?",
        options: [
          "The first and last letters of the word",
          "The first letter",
          "The letters of the word, sorted",
          "The word reversed",
        ],
        answer: 2,
        why: "Anagrams use the same letters, so sorting the letters gives the same key. A tuple of letter counts works too.",
      },
      {
        q: "The array never changes and you must answer many 'sum of items i to j' questions. What do you precompute?",
        options: [
          "A sorted copy",
          "A hash set of the values",
          "The largest value",
          "Prefix sums",
        ],
        answer: 3,
        why: "With prefix sums, every range sum is one subtraction.",
      },
    ],
  },

  "two-pointers": {
    title: "Two pointers",
    minutes: 8,
    intro:
      "Keep two positions in a sequence and move them by a rule, instead of checking every pair. Many searches that take n\u00b2 steps take one pass this way.",
    blocks: [
      { t: "h", text: "How it is built: two numbers that add up to 10" },
      {
        t: "p",
        text: "The array is sorted. Checking every pair is n\u00b2 work. Instead, put one pointer at each end and let the sum decide which one moves. Step through it.",
      },
      {
        t: "trace",
        label: "Sorted array 1, 3, 4, 6, 8, 11 and target 10",
        values: [1, 3, 4, 6, 8, 11],
        steps: [
          {
            pointers: { L: 0, R: 5 },
            window: [0, 5],
            text: "1 + 11 = 12, more than 10. 11 plus any number in range is still too big, so drop 11.",
          },
          {
            pointers: { L: 0, R: 4 },
            window: [0, 4],
            text: "1 + 8 = 9, less than 10. 1 plus any number in range is still too small, so drop 1.",
          },
          {
            pointers: { L: 1, R: 4 },
            window: [1, 4],
            text: "3 + 8 = 11, more than 10. Drop 8.",
          },
          {
            pointers: { L: 1, R: 3 },
            window: [1, 3],
            text: "3 + 6 = 9, less than 10. Drop 3.",
          },
          {
            pointers: { L: 2, R: 3 },
            window: [2, 3],
            hit: [2, 3],
            text: "4 + 6 = 10. Found it: indices 2 and 3.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def two_sum_sorted(nums, target):\n    l, r = 0, len(nums) - 1\n    while l < r:\n        s = nums[l] + nums[r]\n        if s == target:\n            return [l, r]\n        if s < target:\n            l += 1      # the left number is too small for every partner left\n        else:\n            r -= 1      # the right number is too big for every partner left\n    return []",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "If the sum is too big, the right number is too big for every partner still in range, so it can never be part of the answer. Drop it. If the sum is too small, the left number is too small for every partner left. Drop that one. Each step removes one candidate, so there are at most n steps.",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "The input is sorted, or you can sort it first.",
          "You want a pair or triple that meets a condition.",
          "You compare the two ends of something, like a palindrome.",
          "You rewrite an array in place, with one pointer reading and one writing.",
        ],
      },
      { t: "h", text: "Three shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Opposite ends",
            text: "Start at both ends, move inward. Example: Valid Palindrome.",
          },
          {
            title: "Reader and writer",
            text: "Both move the same way; one scans, one writes. Example: Remove Duplicates From Sorted Array.",
          },
          {
            title: "Sort, then squeeze",
            text: "Fix one number, run two pointers over the rest. Example: 3Sum.",
          },
        ],
      },
      {
        t: "table",
        caption: "What it costs, for the example above",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Check every pair", "O(n\u00b2)", "O(1)"],
          ["Hash map (Arrays & Hashing)", "O(n)", "O(n)"],
          ["Two pointers, input already sorted", "O(n)", "O(1)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Moving both pointers in one step, so you skip the answer.",
          "Using l <= r when the pair needs two different elements.",
          "Forgetting duplicates in 3Sum, which repeats answers.",
        ],
      },
    ],
    quiz: [
      {
        q: "Sorted array 1, 3, 4, 6, 8, 11, target 10, with the pointers at both ends. The sum is 12. What do you do?",
        options: [
          "Move the left pointer right",
          "Move the right pointer left",
          "Move both pointers",
          "Stop: there is no answer",
        ],
        answer: 1,
        why: "11 is too big for every partner still in range, so it can never be part of the answer. Drop it by moving the right pointer left.",
      },
      {
        q: "Which condition does the opposite-ends technique rely on?",
        options: [
          "The input is sorted, or the question allows sorting it",
          "The input has no duplicates, so each value appears only once",
          "The input has an even length",
          "The input fits in a hash map",
        ],
        answer: 0,
        why: "The sorted order is what lets one comparison discard a whole end.",
      },
      {
        q: "Removing duplicates from a sorted array in place: what does the writer pointer mark?",
        options: [
          "Where the last duplicate was found",
          "The middle of the array",
          "Where the next kept value goes",
          "The smallest value",
        ],
        answer: 2,
        why: "The reader scans every value. The writer only moves when the reader finds a value worth keeping.",
      },
      {
        q: "The array is not sorted and you sort it first, then use two pointers. What is the total time?",
        options: ["O(n)", "O(log n)", "O(n\u00b2)", "O(n log n)"],
        answer: 3,
        why: "Sorting costs O(n log n), and the pointer pass adds only O(n), so sorting dominates.",
      },
    ],
  },
};

export const LESSONS: Record<string, Lesson> = {
  ...WRITTEN,
  ...LESSONS_A,
  ...LESSONS_B,
  ...LESSONS_C,
  ...LESSONS_D,
};
