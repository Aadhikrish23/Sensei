import type { Lesson } from "../../lesson.types.js";

// Lessons for Sliding Window, Stack, Binary Search and Linked List.

export const LESSONS_A: Record<string, Lesson> = {
  "sliding-window": {
    title: "Sliding window",
    minutes: 9,
    intro:
      "A window is a range of the array with a left and a right edge. Move the edges forward and update what you know about the range, instead of starting over for every range.",
    blocks: [
      { t: "h", text: "How it is built: the longest run with no repeated letter" },
      {
        t: "p",
        text: "Checking every substring is n\u00b2 work or worse. Instead, grow the window on the right one letter at a time. When a letter repeats, move the left edge past its last place. Step through it.",
      },
      {
        t: "trace",
        label: "Letters a, b, c, a, b, b",
        values: ["a", "b", "c", "a", "b", "b"],
        steps: [
          { pointers: { L: 0, R: 0 }, window: [0, 0], text: "Add a. The window is 'a', length 1." },
          { pointers: { L: 0, R: 2 }, window: [0, 2], hit: [0, 1, 2], text: "Add b, then c. 'abc' has no repeat: best so far is 3." },
          { pointers: { L: 1, R: 3 }, window: [1, 3], text: "a repeats; its last place is 0. Move L to 1. Window 'bca', still 3." },
          { pointers: { L: 2, R: 4 }, window: [2, 4], text: "b repeats; its last place is 1. Move L to 2. Window 'cab', still 3." },
          { pointers: { L: 5, R: 5 }, window: [5, 5], text: "b repeats; its last place is 4. Move L to 5. Window 'b'. The answer stays 3." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def longest_unique(s):\n    last = {}                  # letter -> last index seen\n    l = best = 0\n    for r, ch in enumerate(s):\n        if ch in last and last[ch] >= l:\n            l = last[ch] + 1       # jump past the repeat\n        last[ch] = r\n        best = max(best, r - l + 1)\n    return best",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "Each edge only moves forward. R moves n times and L moves at most n times, so the whole scan is O(n). You never need to look back, because a window that broke the rule stays broken if you only make it bigger.",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "The question asks for the longest, shortest or best contiguous range.",
          "The range must keep a rule: a sum limit, no repeats, a letter count.",
          "Adding or removing one item updates your summary in one step.",
          "The window has a fixed size k and slides one step at a time.",
        ],
      },
      { t: "h", text: "Three shapes you will see" },
      {
        t: "cards",
        items: [
          { title: "Fixed size", text: "Add the item on the right, remove the one that falls off the left. Example: Permutation in String." },
          { title: "Grow and shrink", text: "Grow on the right; shrink on the left while the window breaks the rule. Example: Minimum Size Subarray Sum." },
          { title: "Window maximum", text: "Keep a queue of indices with falling values; the front is the maximum. Example: Sliding Window Maximum." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "# shortest range with sum >= target (all numbers positive)\nl, total, best = 0, 0, float('inf')\nfor r, n in enumerate(nums):\n    total += n\n    while total >= target:     # still enough: try smaller\n        best = min(best, r - l + 1)\n        total -= nums[l]\n        l += 1",
      },
      {
        t: "table",
        caption: "What it costs, for the longest unique substring",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Check every substring", "O(n\u00b3)", "O(n)"],
          ["Sliding window with a map", "O(n)", "O(size of alphabet)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Moving L backwards because an old index is still in the map. Check it is at least L.",
          "Using grow-and-shrink with negative numbers: a sum can fall and rise again.",
          "Updating the best answer before the window is valid again.",
          "Off by one in the length: it is r - l + 1.",
        ],
      },
    ],
    quiz: [
      {
        q: "Why is a grow-and-shrink window O(n) even with a loop inside a loop?",
        options: [
          "The inner loop runs once at most",
          "Each edge moves forward only, at most n times each",
          "The input is sorted",
          "The inner loop restarts from L but a hash map makes each step free",
        ],
        answer: 1,
        why: "L and R never go back, so together they make at most 2n moves.",
      },
      {
        q: "Minimum Size Subarray Sum: when do you shrink from the left?",
        options: [
          "While the sum is still smaller than the target value",
          "When R reaches the end",
          "While the sum is still at least the target",
          "Never: the window has a fixed size",
        ],
        answer: 2,
        why: "A valid window is a candidate; shrinking tries to find a shorter one that is still valid.",
      },
      {
        q: "Permutation in String uses a window of which size?",
        options: [
          "The length of the shorter string",
          "One letter",
          "It grows without limit",
          "The length of the longer string",
        ],
        answer: 0,
        why: "A permutation has exactly as many letters as the pattern, so the window is fixed at that length.",
      },
      {
        q: "Sliding Window Maximum keeps a queue. What is at its front?",
        options: [
          "The newest index",
          "The index of the smallest value in the current window",
          "The middle of the window",
          "The index of the largest value in the window",
        ],
        answer: 3,
        why: "Values smaller than a newer one are dropped from the back, so the front is always the maximum.",
      },
    ],
  },

  stack: {
    title: "Stack",
    minutes: 8,
    intro:
      "A stack hands back the last thing you put in. Use it when the newest open item is the one that must be closed or answered next.",
    blocks: [
      { t: "h", text: "How it is built: the next warmer day" },
      {
        t: "p",
        text: "For each day you want how many days until it gets warmer. Keep a stack of days still waiting. When a warmer day arrives, it answers every colder day on top of the stack. Step through it.",
      },
      {
        t: "trace",
        label: "Temperatures 30, 32, 31, 29, 35",
        values: [30, 32, 31, 29, 35],
        steps: [
          { pointers: { i: 0 }, window: [0, 0], text: "Stack is empty. Push day 0 (30)." },
          { pointers: { i: 1 }, window: [0, 1], hit: [0], text: "32 beats 30. Pop day 0: answer 1. Push day 1." },
          { pointers: { i: 2 }, window: [1, 2], text: "31 does not beat 32. Push day 2. Stack: 32, 31." },
          { pointers: { i: 3 }, window: [1, 3], text: "29 beats nothing. Push day 3. Stack: 32, 31, 29." },
          { pointers: { i: 4 }, window: [1, 4], hit: [1, 2, 3], text: "35 beats 29, 31 and 32. Pop all three: answers 1, 2 and 3. Push day 4." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def daily_temperatures(temps):\n    ans = [0] * len(temps)\n    stack = []                 # indices still waiting\n    for i, t in enumerate(temps):\n        while stack and temps[stack[-1]] < t:\n            j = stack.pop()\n            ans[j] = i - j\n        stack.append(i)\n    return ans",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "The waiting days on the stack always fall in temperature from bottom to top. A new day can only answer the top ones first, and it stops at the first day that is warmer. Each index is pushed once and popped once, so the work is O(n).",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "Things open and close in nested order, like brackets.",
          "Each new item acts on the last one or two items.",
          "You need the next greater or next smaller value for each item.",
          "You have to undo or go back one level, like '..' in a path.",
        ],
      },
      { t: "h", text: "Two shapes you will see" },
      {
        t: "cards",
        items: [
          { title: "A plain stack", text: "Push openers, pop on a closer and check they match. Example: Valid Parentheses." },
          { title: "Monotonic stack", text: "Keep the stack sorted; pop when a new item breaks the order. Example: Largest Rectangle in Histogram." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def valid(s):\n    pairs = {')': '(', ']': '[', '}': '{'}\n    stack = []\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return not stack           # nothing left open",
      },
      {
        t: "table",
        caption: "What it costs, for Daily Temperatures",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Look ahead from every day", "O(n\u00b2)", "O(1)"],
          ["Monotonic stack", "O(n)", "O(n)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Popping from an empty stack. Check it first.",
          "Forgetting to check the stack is empty at the end.",
          "Storing values when you need the distance: store indices.",
          "In Reverse Polish Notation, swapping the order of the two popped numbers for - and /.",
        ],
      },
    ],
    quiz: [
      {
        q: "Valid Parentheses reads ')' and the stack is empty. What is the answer?",
        options: ["Valid so far", "Invalid", "Push it", "Skip it"],
        answer: 1,
        why: "A closer with nothing open can never be matched.",
      },
      {
        q: "In Daily Temperatures, what does the stack hold?",
        options: [
          "Indices of days still waiting for a warmer day",
          "The warmest temperature so far",
          "Every answer found",
          "Temperatures in rising order from bottom to top",
        ],
        answer: 0,
        why: "Indices let you work out the distance when a warmer day pops them.",
      },
      {
        q: "Why is a monotonic stack O(n) though it has a while loop inside a for loop?",
        options: [
          "The while loop runs at most once for each pass of the for loop",
          "The input is sorted",
          "Each index is pushed once and popped at most once",
          "Python lists are fast",
        ],
        answer: 2,
        why: "The total number of pops across the whole run can not be more than the number of pushes, which is n.",
      },
      {
        q: "Evaluate '4 2 -' in Reverse Polish Notation. The pops give 2, then 4. What is the result?",
        options: ["-2", "6", "8", "2"],
        answer: 3,
        why: "The first pop is the right side. So it is 4 - 2 = 2.",
      },
    ],
  },

  "binary-search": {
    title: "Binary search",
    minutes: 9,
    intro:
      "When the data is sorted, or the answers line up from 'no' to 'yes', one comparison can throw away half of what is left. That finds a value in log n steps.",
    blocks: [
      { t: "h", text: "How it is built: find 23" },
      {
        t: "p",
        text: "Keep a range [L, R] where the target must be if it exists. Look at the middle. If it is too small, the target is to the right; if too big, to the left. Step through it.",
      },
      {
        t: "trace",
        label: "Sorted array 2, 5, 8, 12, 16, 23, 38 and target 23",
        values: [2, 5, 8, 12, 16, 23, 38],
        steps: [
          { pointers: { L: 0, M: 3, R: 6 }, window: [0, 6], text: "Middle is 12, smaller than 23. Everything up to 12 is too small. L moves to 4." },
          { pointers: { L: 4, M: 5, R: 6 }, window: [4, 6], hit: [5], text: "Middle is 23. Found it at index 5, after two looks." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def search(nums, target):\n    l, r = 0, len(nums) - 1\n    while l <= r:\n        m = (l + r) // 2\n        if nums[m] == target:\n            return m\n        if nums[m] < target:\n            l = m + 1          # target is right of m\n        else:\n            r = m - 1          # target is left of m\n    return -1                  # l is where it would be inserted",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "The rule 'if the target exists, it is in [L, R]' stays true after each step. Each step halves the range, so after about log\u2082 n steps it is empty or you found it. A million items take about 20 looks.",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "The input is sorted, even if rotated or laid out as a grid.",
          "You can ask a yes or no question that flips once, like 'can I finish at speed k?'.",
          "The question wants O(log n).",
          "You search for the first or last place a condition holds.",
        ],
      },
      { t: "h", text: "Shapes you will see" },
      {
        t: "cards",
        items: [
          { title: "Sorted list", text: "Compare with the middle and drop half. Example: Search a 2D Matrix, as one long list." },
          { title: "Rotated array", text: "One half is always sorted. Check if the target falls in it. Example: Search in Rotated Sorted Array." },
          { title: "Search the answer", text: "Binary search over possible answers with a check function. Example: Koko Eating Bananas." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "# smallest value in a rotated sorted array\nl, r = 0, len(nums) - 1\nwhile l < r:\n    m = (l + r) // 2\n    if nums[m] > nums[r]:\n        l = m + 1      # the drop is right of m\n    else:\n        r = m          # m could be the minimum\nreturn nums[l]",
      },
      {
        t: "table",
        caption: "What it costs, to find one value",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["Scan every item", "O(n)", "O(1)"],
          ["Binary search, sorted input", "O(log n)", "O(1)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Mixing loop styles: l <= r with r = m - 1, or l < r with r = m. Pick one and keep it.",
          "Writing l = m instead of l = m + 1, which can loop forever.",
          "With duplicates in a rotated array, you may not know which half is sorted: shrink by one.",
          "Searching the answer when the check is not one-way (no, no, yes, yes).",
        ],
      },
    ],
    quiz: [
      {
        q: "About how many looks does binary search need for 1,000,000 sorted items?",
        options: ["1,000", "20", "500,000", "1"],
        answer: 1,
        why: "2\u00b2\u2070 is about a million, so halving takes about 20 steps.",
      },
      {
        q: "Search Insert Position: the target is not found. What do you return?",
        options: ["-1", "r", "l", "The middle index"],
        answer: 2,
        why: "When the loop ends, l sits on the first item bigger than the target, which is where it belongs.",
      },
      {
        q: "Find the minimum of a rotated array: nums[m] > nums[r]. Where is the minimum?",
        options: [
          "Right of m",
          "At m",
          "Left of m",
          "At index 0",
        ],
        answer: 0,
        why: "The middle is bigger than the end, so the drop back to small values comes after m.",
      },
      {
        q: "What must be true to binary search over possible answers?",
        options: [
          "The input array itself is sorted in increasing order, and every value in it is different from the others",
          "The answer is an integer below 100",
          "There are no duplicates",
          "The check is 'no' for all small values and 'yes' for all larger ones, or the reverse",
        ],
        answer: 3,
        why: "The answers need to flip once, so the middle tells you which half to drop.",
      },
    ],
  },

  "linked-list": {
    title: "Linked list",
    minutes: 9,
    intro:
      "A linked list is a chain of nodes, each pointing at the next. You can not jump to an index, but you can rewire a pointer in one step. Most problems are about changing pointers in the right order.",
    blocks: [
      { t: "h", text: "How it is built: reverse a list" },
      {
        t: "p",
        text: "Walk the list once with three names: prev, cur and nxt. Save the next node first, then point cur back at prev, then move both forward. Step through it.",
      },
      {
        t: "trace",
        label: "List 1 -> 2 -> 3 -> 4",
        values: [1, 2, 3, 4],
        steps: [
          { pointers: { cur: 0 }, window: [0, 0], text: "prev is None. Save nxt = 2. Point 1 at None. Now prev = 1." },
          { pointers: { prev: 0, cur: 1 }, window: [0, 1], text: "Save nxt = 3. Point 2 at 1. The front part is 2 -> 1." },
          { pointers: { prev: 1, cur: 2 }, window: [0, 2], text: "Save nxt = 4. Point 3 at 2. Now 3 -> 2 -> 1." },
          { pointers: { prev: 2, cur: 3 }, window: [0, 3], hit: [3], text: "Point 4 at 3. cur becomes None, so stop. prev = 4 is the new head." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def reverse(head):\n    prev, cur = None, head\n    while cur:\n        nxt = cur.next         # save before you rewire\n        cur.next = prev\n        prev, cur = cur, nxt\n    return prev                # the new head",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "Before you change cur.next, you save it, so the rest of the list is never lost. Each node is touched once: O(n) time and O(1) extra space.",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "You must reverse, split or reorder the list in place.",
          "You merge two or more sorted lists.",
          "You need the middle, or the nth node from the end, in one pass.",
          "You must tell whether the list loops back on itself.",
        ],
      },
      { t: "h", text: "Three shapes you will see" },
      {
        t: "cards",
        items: [
          { title: "Reverse and rewire", text: "Flip next pointers with prev, cur and nxt. Example: Reorder List." },
          { title: "Dummy head and merge", text: "Start from a fake node so the first real node needs no special case. Example: Merge Two Sorted Lists." },
          { title: "Fast and slow", text: "One pointer moves two steps, one moves one. They meet in a cycle, and slow ends at the middle. Example: Linked List Cycle." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def merge(a, b):\n    dummy = tail = ListNode()\n    while a and b:\n        if a.val <= b.val:\n            tail.next, a = a, a.next\n        else:\n            tail.next, b = b, b.next\n        tail = tail.next\n    tail.next = a or b         # attach what is left\n    return dummy.next",
      },
      {
        t: "table",
        caption: "What it costs, for common tasks",
        head: ["Task", "Time", "Extra space"],
        rows: [
          ["Reverse in place", "O(n)", "O(1)"],
          ["Merge two sorted lists", "O(n + m)", "O(1)"],
          ["Merge k lists with a heap", "O(n log k)", "O(k)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Changing cur.next before saving it, which loses the rest of the list.",
          "Forgetting the empty list or the one-node list.",
          "Returning head after reversing instead of prev.",
          "Not cutting the list in two before reversing the second half, which makes a cycle.",
        ],
      },
    ],
    quiz: [
      {
        q: "When reversing a list, what must you do before setting cur.next = prev?",
        options: [
          "Move prev forward",
          "Save cur.next",
          "Check the list is sorted",
          "Count the nodes",
        ],
        answer: 1,
        why: "cur.next is the only link to the rest of the list. Once you overwrite it, the rest is lost.",
      },
      {
        q: "Why use a dummy head when merging two lists?",
        options: [
          "It halves the number of comparisons needed while the two lists are merged",
          "It sorts the lists",
          "The first real node is attached like every other node",
          "It stops cycles",
        ],
        answer: 2,
        why: "Without it, you need a special case to pick the head. With it, you return dummy.next.",
      },
      {
        q: "Remove the nth node from the end in one pass. How?",
        options: [
          "Two pointers n nodes apart, moved together",
          "Count the nodes into a set, then jump straight to it",
          "Store every node in a set",
          "Binary search the length",
        ],
        answer: 0,
        why: "When the front pointer reaches the end, the back pointer sits just before the node to remove.",
      },
      {
        q: "Fast moves two steps, slow moves one. The list has a cycle. What happens?",
        options: [
          "Fast reaches None",
          "Slow reaches None",
          "Fast skips past slow every lap",
          "They meet inside the cycle",
        ],
        answer: 3,
        why: "Inside the cycle, fast gains one step each turn, so it must land on slow.",
      },
    ],
  },
};
