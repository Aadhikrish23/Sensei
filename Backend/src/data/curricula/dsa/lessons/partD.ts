import type { Lesson } from "../../lesson.types.js";

// Lessons for greedy, intervals, math-geometry and bit-manipulation.

export const LESSONS_D: Record<string, Lesson> = {
  greedy: {
    title: "Greedy",
    minutes: 9,
    intro:
      "A greedy method makes the best choice it can see right now and never goes back. It is fast and short, but it only works when you can argue that the local choice never hurts later.",
    blocks: [
      { t: "h", text: "How it is built: can you reach the last index?" },
      {
        t: "p",
        text: "Each number says how far you may jump from that spot. Do not try every path. Walk left to right and keep one value: the farthest index you can reach so far. If you ever stand past it, you are stuck. Step through it.",
      },
      {
        t: "trace",
        label: "Jumps 2, 3, 1, 1, 4",
        values: [2, 3, 1, 1, 4],
        steps: [
          {
            pointers: { i: 0 },
            window: [0, 2],
            text: "From index 0 you can jump 2. Farthest reach is now 2.",
          },
          {
            pointers: { i: 1 },
            window: [0, 4],
            text: "Index 1 is within reach. 1 + 3 = 4, so the farthest reach is now 4.",
          },
          {
            pointers: { i: 1 },
            window: [0, 4],
            hit: [4],
            text: "Reach 4 is the last index. Answer: yes, without looking at the rest.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def can_jump(nums):\n    reach = 0\n    for i, n in enumerate(nums):\n        if i > reach:          # this spot cannot be reached\n            return False\n        reach = max(reach, i + n)\n    return True",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "Every index up to the farthest reach can be reached, because you can always take a shorter jump. So one number holds everything you need. You never have to remember which path got you there.",
      },
      { t: "h", text: "Another one-value sweep: the best subarray sum" },
      {
        t: "p",
        text: "In Maximum Subarray, keep a running sum. If it goes below zero, it can only drag down whatever comes next, so start again from zero. Keep the best sum you have seen.",
      },
      {
        t: "code",
        lang: "python",
        text: "def max_subarray(nums):\n    best, cur = nums[0], 0\n    for n in nums:\n        cur = max(cur, 0) + n   # drop a negative running sum\n        best = max(best, cur)\n    return best",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "One pass with one or two running values is enough to decide.",
          "A choice made now never blocks a better choice later.",
          "Sorting first makes the right choice obvious, such as 'earliest end first'.",
          "A brute force tries many paths that you can show are never better.",
        ],
      },
      { t: "h", text: "Shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "One running value",
            text: "Sweep once and keep a sum, a count or a range. Example: Maximum Subarray, Valid Parenthesis String.",
          },
          {
            title: "Jump and reach",
            text: "Track how far you can get. Example: Jump Game, Jump Game II.",
          },
          {
            title: "Restart on failure",
            text: "When the running total fails, the next start is after that point. Example: Gas Station.",
          },
        ],
      },
      {
        t: "table",
        caption: "What it costs, for Jump Game",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Try every path", "Exponential", "O(n)"],
          ["Dynamic programming", "O(n\u00b2)", "O(n)"],
          ["Greedy farthest reach", "O(n)", "O(1)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Trusting a greedy rule without a reason. Try a small counterexample first.",
          "Starting the best sum at 0 when every number can be negative.",
          "In Gas Station, restarting at the same index instead of the one after the failure.",
        ],
      },
    ],
    quiz: [
      {
        q: "In Jump Game, what single value do you keep while walking the array?",
        options: [
          "The number of jumps so far",
          "The farthest index you can reach",
          "The largest number seen",
          "The last index you stood on",
        ],
        answer: 1,
        why: "Every index up to the farthest reach is reachable, so that one number decides the answer.",
      },
      {
        q: "In Maximum Subarray, the running sum drops to -3. What do you do before adding the next number?",
        options: [
          "Keep it, it may grow later",
          "Stop the loop",
          "Reset the running sum to 0",
          "Double it",
        ],
        answer: 2,
        why: "A negative prefix only lowers whatever follows, so starting fresh is never worse.",
      },
      {
        q: "In Gas Station, the tank first goes below zero at station 5 when starting from 0. Where do you try next?",
        options: ["Station 1", "Station 5", "Station 4", "Station 6"],
        answer: 3,
        why: "Any start from 1 to 5 would arrive at that point with no more fuel than before, so they all fail too. Try the station after.",
      },
      {
        q: "What makes a greedy method correct?",
        options: [
          "You can argue the local best choice never hurts the final answer",
          "The input is small",
          "The input is sorted first, which guarantees every local choice is the right one",
          "It runs in O(n)",
        ],
        answer: 0,
        why: "Speed and sorting do not prove anything. The method is right only if the local choice is always safe.",
      },
    ],
  },

  intervals: {
    title: "Intervals",
    minutes: 8,
    intro:
      "Interval problems give you ranges with a start and an end. Sort them by start and most questions become a single pass that compares each range with the last one you kept.",
    blocks: [
      { t: "h", text: "How it is built: merge overlapping ranges" },
      {
        t: "p",
        text: "Sort by start. Then a new range either overlaps the last kept range, or starts after it ends. If it overlaps, stretch the end. If not, keep it as a new range. Step through it.",
      },
      {
        t: "trace",
        label: "Ranges sorted by start: 1-3, 2-6, 8-10, 9-12",
        values: ["1-3", "2-6", "8-10", "9-12"],
        steps: [
          {
            pointers: { i: 0 },
            window: [0, 0],
            text: "Nothing kept yet. Keep 1-3.",
          },
          {
            pointers: { i: 1 },
            window: [0, 1],
            hit: [0, 1],
            text: "2-6 starts at 2, before 3 ends. They overlap. The kept range becomes 1-6.",
          },
          {
            pointers: { i: 2 },
            window: [2, 2],
            text: "8-10 starts after 6. No overlap. Keep 8-10 as a new range.",
          },
          {
            pointers: { i: 3 },
            window: [2, 3],
            hit: [2, 3],
            text: "9-12 starts before 10 ends. Stretch to 8-12. Answer: 1-6 and 8-12.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def merge(intervals):\n    intervals.sort(key=lambda x: x[0])\n    out = []\n    for s, e in intervals:\n        if out and s <= out[-1][1]:     # overlaps the last kept range\n            out[-1][1] = max(out[-1][1], e)\n        else:\n            out.append([s, e])\n    return out",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "After sorting, no later range can start before the current one. So a range can only overlap the last kept range, never an older one. One comparison per range is enough.",
      },
      { t: "h", text: "How many at the same time?" },
      {
        t: "p",
        text: "Meeting Rooms II asks for the most meetings running at once. Sort by start and keep a min-heap of end times. Before adding a meeting, look at the room that frees up first: if it is empty by now, reuse it, otherwise open a new one. The heap never shrinks, so its final size is the answer.",
      },
      {
        t: "code",
        lang: "python",
        text: "import heapq\n\ndef min_rooms(meetings):\n    meetings.sort()\n    ends = []                       # end times of rooms in use\n    for s, e in meetings:\n        if ends and ends[0] <= s:   # earliest room is free again\n            heapq.heappop(ends)\n        heapq.heappush(ends, e)\n    return len(ends)",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "The input is a list of start and end pairs.",
          "You must merge, insert, or count overlaps.",
          "You must remove the fewest ranges so none overlap.",
          "You must know how many ranges are active at one moment.",
        ],
      },
      { t: "h", text: "Shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Sort by start, merge",
            text: "Compare with the last kept range. Example: Merge Intervals, Insert Interval.",
          },
          {
            title: "Sort by end, keep",
            text: "Keep the range that ends first; it leaves the most room. Example: Non-overlapping Intervals.",
          },
          {
            title: "Heap of end times",
            text: "Count what is active now. Example: Meeting Rooms II, Minimum Interval to Include Each Query.",
          },
        ],
      },
      {
        t: "table",
        caption: "What it costs, for Merge Intervals",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Compare every pair, repeat until stable", "O(n\u00b2) or worse", "O(n)"],
          ["Sort, then one pass", "O(n log n)", "O(n)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting to sort first.",
          "Setting the new end to the next range's end instead of the larger of the two ends.",
          "Mixing up whether touching ranges, like 1-3 and 3-5, count as overlapping. Read the problem.",
        ],
      },
    ],
    quiz: [
      {
        q: "Before merging intervals, how do you sort them?",
        options: ["By length", "By start", "By the middle of each range", "No sort is needed"],
        answer: 1,
        why: "Sorting by start means each range can only overlap the last kept one.",
      },
      {
        q: "The last kept range is 1-8 and the next is 2-5. What is the kept range after merging?",
        options: ["1-5", "2-8", "1-8", "2-5"],
        answer: 2,
        why: "Take the larger end. 2-5 sits fully inside 1-8, so nothing changes.",
      },
      {
        q: "To remove the fewest intervals so none overlap, which interval do you keep when two clash?",
        options: [
          "The one that ends earlier",
          "The one that starts earlier",
          "The longer one",
          "Either, it does not matter",
        ],
        answer: 0,
        why: "Ending earlier leaves the most room for the ranges that follow.",
      },
      {
        q: "In Meeting Rooms II, what does the min-heap hold?",
        options: [
          "Start times of the meetings not yet given a room",
          "Meeting lengths",
          "Room numbers",
          "End times of meetings using a room",
        ],
        answer: 3,
        why: "The smallest end time tells you whether the earliest room is free when the next meeting starts.",
      },
    ],
  },

  "math-geometry": {
    title: "Math & Geometry",
    minutes: 9,
    intro:
      "These problems test careful handling of digits and grids. There is rarely a clever data structure. The work is in carries, borders, and doing it in place.",
    blocks: [
      { t: "h", text: "How it is built: add one to a number stored as digits" },
      {
        t: "p",
        text: "Start at the last digit. A 9 becomes 0 and passes a carry left. Any other digit just goes up by one and you stop. Step through it.",
      },
      {
        t: "trace",
        label: "Digits 1, 2, 9, 9 (the number 1299)",
        values: [1, 2, 9, 9],
        steps: [
          {
            pointers: { i: 3 },
            window: [3, 3],
            text: "9 + 1 = 10. Write 0, carry 1 to the left.",
          },
          {
            pointers: { i: 2 },
            window: [2, 3],
            text: "9 + 1 = 10 again. Write 0, carry 1.",
          },
          {
            pointers: { i: 1 },
            window: [1, 3],
            hit: [1, 2, 3],
            text: "2 + 1 = 3, no carry. Stop. Answer: 1, 3, 0, 0.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def plus_one(digits):\n    for i in range(len(digits) - 1, -1, -1):\n        if digits[i] < 9:\n            digits[i] += 1\n            return digits\n        digits[i] = 0            # 9 becomes 0, carry on\n    return [1] + digits          # every digit was 9",
      },
      { t: "h", text: "Grids in place" },
      {
        t: "p",
        text: "To rotate a square matrix a quarter turn clockwise, transpose it (swap cell r, c with c, r), then reverse each row. No second matrix is needed.",
      },
      {
        t: "code",
        lang: "python",
        text: "def rotate(m):\n    n = len(m)\n    for r in range(n):\n        for c in range(r + 1, n):   # only above the diagonal\n            m[r][c], m[c][r] = m[c][r], m[r][c]\n    for row in m:\n        row.reverse()",
      },
      {
        t: "p",
        text: "Spiral order works with four borders: top, bottom, left, right. Walk one edge, then move that border inward. Stop when the borders cross.",
      },
      { t: "h", text: "Fast power" },
      {
        t: "p",
        text: "For x to the power n, square the base and halve the exponent. If the exponent is odd, multiply the result by the base first. That takes log n steps, not n.",
      },
      {
        t: "code",
        lang: "python",
        text: "def my_pow(x, n):\n    if n < 0:\n        x, n = 1 / x, -n\n    result = 1\n    while n:\n        if n & 1:\n            result *= x\n        x *= x\n        n >>= 1\n    return result",
      },
      { t: "h", text: "Shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Matrices and points",
            text: "Swap, rotate or walk a grid. Example: Rotate Image, Spiral Matrix, Set Matrix Zeroes.",
          },
          {
            title: "Digits and carries",
            text: "Work from the last digit. Example: Plus One, Multiply Strings.",
          },
          {
            title: "Number tricks",
            text: "Spot a cycle or halve the work. Example: Happy Number, Pow(x, n).",
          },
        ],
      },
      {
        t: "table",
        caption: "What it costs",
        head: ["Problem", "Time", "Extra space"],
        rows: [
          ["Plus One", "O(n)", "O(1)"],
          ["Rotate Image (n by n)", "O(n\u00b2)", "O(1)"],
          ["Pow(x, n), fast power", "O(log n)", "O(1)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting the case where every digit is 9, so the number grows by one digit.",
          "Transposing the full matrix, which swaps every pair twice and undoes the work.",
          "Ignoring a negative exponent in Pow(x, n).",
          "In Set Matrix Zeroes, writing zeros while still scanning, so new zeros spread.",
        ],
      },
    ],
    quiz: [
      {
        q: "What is Plus One on the digits 9, 9?",
        options: ["9, 10", "1, 0, 0", "0, 0", "1, 9, 9"],
        answer: 1,
        why: "Both 9s become 0 with a carry, and the final carry adds a new leading 1.",
      },
      {
        q: "Which steps rotate a square matrix 90 degrees clockwise in place?",
        options: [
          "Transpose, then reverse each column",
          "Reverse the order of the rows only",
          "Transpose, then reverse each row",
          "Transpose twice",
        ],
        answer: 2,
        why: "Transposing flips across the diagonal, and reversing each row then turns that into a clockwise quarter turn.",
      },
      {
        q: "Why does fast power take O(log n) steps?",
        options: [
          "It uses a hash map",
          "It sorts the digits",
          "It skips every odd exponent and only handles the even ones",
          "The exponent is halved at each step",
        ],
        answer: 3,
        why: "Halving n each time reaches 0 after about log n steps.",
      },
      {
        q: "In Happy Number, how do you know the process will never reach 1?",
        options: [
          "A number repeats, so it is in a cycle",
          "The digit squares push the number above 100",
          "The number is odd",
          "It takes more than 10 steps",
        ],
        answer: 0,
        why: "Once a value repeats, the same steps repeat forever. A set or slow and fast pointers can spot it.",
      },
    ],
  },

  "bit-manipulation": {
    title: "Bit Manipulation",
    minutes: 8,
    intro:
      "Every integer is a row of bits. A few operators, AND, OR, XOR and shifts, let you test, set, clear and cancel those bits in one step each.",
    blocks: [
      { t: "h", text: "How it is built: the number that appears once" },
      {
        t: "p",
        text: "Every number appears twice except one. XOR has two useful rules: a ^ a = 0, and a ^ 0 = a. So XOR everything together. The pairs cancel and the single number is left. Step through it.",
      },
      {
        t: "trace",
        label: "Numbers 4, 1, 2, 1, 2",
        values: [4, 1, 2, 1, 2],
        steps: [
          {
            pointers: { i: 0 },
            window: [0, 0],
            text: "0 ^ 4 = 4.",
          },
          {
            pointers: { i: 1 },
            window: [0, 1],
            text: "4 ^ 1 = 5 (100 ^ 001 = 101).",
          },
          {
            pointers: { i: 2 },
            window: [0, 2],
            text: "5 ^ 2 = 7 (101 ^ 010 = 111).",
          },
          {
            pointers: { i: 3 },
            window: [0, 3],
            text: "7 ^ 1 = 6. The two 1s have cancelled.",
          },
          {
            pointers: { i: 4 },
            window: [0, 4],
            hit: [0],
            text: "6 ^ 2 = 4. The two 2s have cancelled. Answer: 4.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def single_number(nums):\n    acc = 0\n    for n in nums:\n        acc ^= n        # equal numbers cancel out\n    return acc",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "XOR works on each bit on its own, and the order does not matter. Each bit of the result flips once per number that has it set. A pair flips it twice, back to where it was.",
      },
      { t: "h", text: "The operators" },
      {
        t: "table",
        caption: "What each one does",
        head: ["Operator", "Python", "Use it to"],
        rows: [
          ["AND", "a & b", "Test or clear bits with a mask"],
          ["OR", "a | b", "Set bits"],
          ["XOR", "a ^ b", "Flip bits, cancel pairs"],
          ["Shift left", "a << k", "Multiply by 2 to the k"],
          ["Shift right", "a >> k", "Divide by 2 to the k, read bit k"],
          ["Clear lowest set bit", "n & (n - 1)", "Count set bits quickly"],
        ],
      },
      { t: "h", text: "Counting set bits" },
      {
        t: "p",
        text: "n & (n - 1) removes the lowest 1 bit. Repeat until n is 0 and count the steps. For Counting Bits, reuse earlier answers: bits(i) = bits(i >> 1) + (i & 1).",
      },
      {
        t: "code",
        lang: "python",
        text: "def count_ones(n):\n    count = 0\n    while n:\n        n &= n - 1      # drop the lowest 1 bit\n        count += 1\n    return count",
      },
      { t: "h", text: "Shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Cancel with XOR",
            text: "Pairs vanish. Example: Single Number, Missing Number.",
          },
          {
            title: "Look at one bit",
            text: "Shift and mask bit by bit. Example: Number of 1 Bits, Reverse Bits.",
          },
          {
            title: "Add with bits",
            text: "XOR is the sum without carry; AND shifted left is the carry. Example: Sum of Two Integers.",
          },
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Python integers have no fixed width. Mask with 0xFFFFFFFF when a problem expects 32 bits.",
          "Mixing up operator order: write (n & 1) == 1 with brackets.",
          "Forgetting to check 32-bit overflow in Reverse Integer.",
        ],
      },
    ],
    quiz: [
      {
        q: "What is 6 ^ 6?",
        options: ["12", "6", "0", "1"],
        answer: 2,
        why: "XOR of a number with itself clears every bit, so the result is 0.",
      },
      {
        q: "What does n & (n - 1) do?",
        options: [
          "Clears the lowest set bit of n",
          "Doubles n",
          "Sets the lowest bit of n",
          "Clears every set bit of n except the highest",
        ],
        answer: 0,
        why: "Subtracting 1 flips the lowest 1 and the zeros below it, so AND keeps everything except that lowest 1.",
      },
      {
        q: "The numbers 0 to 4 with one missing are given as 3, 0, 1, 4. How does XOR find the missing number?",
        options: [
          "XOR only the values together; the result is the missing number itself",
          "XOR every index and value, plus n; what is left is missing",
          "Add the values and divide by 2",
          "Shift each value left",
        ],
        answer: 1,
        why: "Every number that is present appears twice, once as an index or n and once as a value, and cancels. Here that leaves 2.",
      },
      {
        q: "In Sum of Two Integers, what gives the carry bits?",
        options: ["a ^ b", "a | b", "a >> 1", "(a & b) << 1"],
        answer: 3,
        why: "A carry happens where both bits are 1, and it moves one place left.",
      },
    ],
  },
};
