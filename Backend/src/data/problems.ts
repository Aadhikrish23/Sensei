// The coding problem set. Reference solutions are checked against every test
// by tests/problems.test.ts, and are only sent to a user who asks for them.

export type Language = "javascript" | "python";
export type TestCase = { args: unknown[]; expected: unknown };

export type Problem = {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  topic: string;
  statement: string;
  entry: Record<Language, string>;
  params: string[];
  // From a nudge to nearly the whole approach.
  hints: [string, string, string];
  solution: Record<Language, string>;
  // Of both reference solutions: worst case, not counting input or result.
  complexity: { time: string; space: string };
  samples: TestCase[];
  hidden: TestCase[];
};

const t = (args: unknown[], expected: unknown): TestCase => ({ args, expected });

export const PROBLEMS: Problem[] = [
  {
    id: "two-sum",
    title: "Two sum",
    difficulty: "easy",
    topic: "Hashing",
    statement:
      "Given an array of integers and a target, return the indices of the two numbers that add up to the target, smallest index first. Exactly one pair works, and you may not use the same element twice.",
    entry: { javascript: "twoSum", python: "two_sum" },
    params: ["nums", "target"],
    hints: [
      "For each number, you know exactly which other number you need.",
      "Remember the numbers you have already seen and where they were.",
      "Walk once, keeping a map from value to index. Before storing a number, check whether target minus it is in the map.",
    ],
    complexity: { time: "O(n)", space: "O(n)" },
    solution: {
      javascript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const other = seen.get(target - nums[i]);
    if (other !== undefined) return [other, i];
    seen.set(nums[i], i);
  }
  return [];
}`,
      python: `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
    return []`,
    },
    samples: [t([[2, 7, 11, 15], 9], [0, 1]), t([[3, 2, 4], 6], [1, 2])],
    hidden: [
      t([[3, 3], 6], [0, 1]),
      t([[-1, -2, -3, -4, -5], -8], [2, 4]),
      t([[0, 4, 3, 0], 0], [0, 3]),
      t([[1, 5, 9, 13, 20], 33], [3, 4]),
      t([[100, -100, 7], 0], [0, 1]),
    ],
  },
  {
    id: "contains-duplicate",
    title: "Contains duplicate",
    difficulty: "easy",
    topic: "Hashing",
    statement: "Return true if any value appears at least twice in the array, otherwise false.",
    entry: { javascript: "containsDuplicate", python: "contains_duplicate" },
    params: ["nums"],
    hints: [
      "Comparing every pair works but is slow.",
      "Which structure answers 'have I seen this?' quickly?",
      "Add values to a set and stop when one is already there.",
    ],
    complexity: { time: "O(n)", space: "O(n)" },
    solution: {
      javascript: `function containsDuplicate(nums) {
  return new Set(nums).size !== nums.length;
}`,
      python: `def contains_duplicate(nums):
    return len(set(nums)) != len(nums)`,
    },
    samples: [t([[1, 2, 3, 1]], true), t([[1, 2, 3, 4]], false)],
    hidden: [
      t([[]], false),
      t([[7]], false),
      t([[1, 1, 1, 3, 3, 4]], true),
      t([[-1, 1]], false),
      t([[5, 4, 3, 2, 1, 5]], true),
    ],
  },
  {
    id: "valid-parentheses",
    title: "Valid parentheses",
    difficulty: "easy",
    topic: "Stacks",
    statement:
      "Given a string of the characters ()[]{}, return true if every bracket is closed by the same kind of bracket in the correct order.",
    entry: { javascript: "isValid", python: "is_valid" },
    params: ["s"],
    hints: [
      "The most recently opened bracket must close first.",
      "That is last in, first out.",
      "Push openers on a stack; on a closer, the top must be its partner. At the end the stack must be empty.",
    ],
    complexity: { time: "O(n)", space: "O(n)" },
    solution: {
      javascript: `function isValid(s) {
  const pair = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const c of s) {
    if (!(c in pair)) stack.push(c);
    else if (stack.pop() !== pair[c]) return false;
  }
  return stack.length === 0;
}`,
      python: `def is_valid(s):
    pair = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c not in pair:
            stack.append(c)
        elif not stack or stack.pop() != pair[c]:
            return False
    return not stack`,
    },
    samples: [t(["()[]{}"], true), t(["(]"], false)],
    hidden: [
      t([""], true),
      t(["("], false),
      t([")"], false),
      t(["{[()]}"], true),
      t(["([)]"], false),
      t(["(((())))["], false),
    ],
  },
  {
    id: "best-time-to-buy-stock",
    title: "Best time to buy and sell stock",
    difficulty: "easy",
    topic: "Sliding window",
    statement:
      "prices[i] is the price on day i. Buy once and sell on a later day. Return the largest profit possible, or 0 if none is.",
    entry: { javascript: "maxProfit", python: "max_profit" },
    params: ["prices"],
    hints: [
      "For each selling day, which buying day is best?",
      "It is the cheapest day before it.",
      "Keep the lowest price so far and the best difference seen.",
    ],
    complexity: { time: "O(n)", space: "O(1)" },
    solution: {
      javascript: `function maxProfit(prices) {
  let low = Infinity;
  let best = 0;
  for (const price of prices) {
    low = Math.min(low, price);
    best = Math.max(best, price - low);
  }
  return best;
}`,
      python: `def max_profit(prices):
    low = float("inf")
    best = 0
    for price in prices:
        low = min(low, price)
        best = max(best, price - low)
    return best`,
    },
    samples: [t([[7, 1, 5, 3, 6, 4]], 5), t([[7, 6, 4, 3, 1]], 0)],
    hidden: [
      t([[]], 0),
      t([[5]], 0),
      t([[1, 2]], 1),
      t([[2, 4, 1]], 2),
      t([[3, 2, 6, 5, 0, 3]], 4),
    ],
  },
  {
    id: "binary-search",
    title: "Binary search",
    difficulty: "easy",
    topic: "Binary search",
    statement:
      "Given a sorted array of distinct integers and a target, return its index, or -1 if absent. Run in O(log n).",
    entry: { javascript: "search", python: "search" },
    params: ["nums", "target"],
    hints: [
      "Each comparison should discard half of what is left.",
      "Track the left and right edges of the range that could hold the target.",
      "While left <= right, look at the middle and move one edge past it.",
    ],
    complexity: { time: "O(log n)", space: "O(1)" },
    solution: {
      javascript: `function search(nums, target) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
      python: `def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    },
    samples: [t([[-1, 0, 3, 5, 9, 12], 9], 4), t([[-1, 0, 3, 5, 9, 12], 2], -1)],
    hidden: [
      t([[], 1], -1),
      t([[5], 5], 0),
      t([[1, 3], 3], 1),
      t([[1, 3, 5, 7, 9], 1], 0),
      t([[1, 3, 5, 7, 9], 10], -1),
    ],
  },
  {
    id: "maximum-subarray",
    title: "Maximum subarray",
    difficulty: "medium",
    topic: "Dynamic programming",
    statement: "Return the largest sum of any non-empty contiguous part of the array.",
    entry: { javascript: "maxSubArray", python: "max_sub_array" },
    params: ["nums"],
    hints: [
      "Think about the best sum that ends at each position.",
      "A running sum that has gone negative only hurts what follows.",
      "At each number, either extend the running sum or start again from this number; keep the best.",
    ],
    complexity: { time: "O(n)", space: "O(1)" },
    solution: {
      javascript: `function maxSubArray(nums) {
  let run = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    run = Math.max(nums[i], run + nums[i]);
    best = Math.max(best, run);
  }
  return best;
}`,
      python: `def max_sub_array(nums):
    run = best = nums[0]
    for i in range(1, len(nums)):
        run = max(nums[i], run + nums[i])
        best = max(best, run)
    return best`,
    },
    samples: [t([[-2, 1, -3, 4, -1, 2, 1, -5, 4]], 6), t([[1]], 1)],
    hidden: [
      t([[5, 4, -1, 7, 8]], 23),
      t([[-3, -1, -2]], -1),
      t([[0, 0, 0]], 0),
      t([[8, -19, 5, -4, 20]], 21),
      t([[2, -1, 2]], 3),
    ],
  },
  {
    id: "merge-intervals",
    title: "Merge intervals",
    difficulty: "medium",
    topic: "Sorting",
    statement:
      "Merge all overlapping [start, end] intervals and return them sorted by start. Intervals that touch, such as [1,4] and [4,5], overlap.",
    entry: { javascript: "merge", python: "merge" },
    params: ["intervals"],
    hints: [
      "Overlaps are easy to spot once the intervals are in a certain order.",
      "Sort by start.",
      "Compare each interval with the last merged one: extend its end if they overlap, otherwise append.",
    ],
    complexity: { time: "O(n log n)", space: "O(n)" },
    solution: {
      javascript: `function merge(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [start, end] of sorted) {
    const last = out[out.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}`,
      python: `def merge(intervals):
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out`,
    },
    samples: [
      t([[[1, 3], [2, 6], [8, 10], [15, 18]]], [[1, 6], [8, 10], [15, 18]]),
      t([[[1, 4], [4, 5]]], [[1, 5]]),
    ],
    hidden: [
      t([[]], []),
      t([[[1, 4], [0, 4]]], [[0, 4]]),
      t([[[1, 4], [2, 3]]], [[1, 4]]),
      t([[[5, 6], [1, 2]]], [[1, 2], [5, 6]]),
      t([[[10, 12], [2, 9], [3, 4], [8, 11]]], [[2, 12]]),
    ],
  },
  {
    id: "longest-unique-substring",
    title: "Longest substring without repeating characters",
    difficulty: "medium",
    topic: "Sliding window",
    statement: "Return the length of the longest substring in which no character repeats.",
    entry: { javascript: "lengthOfLongestSubstring", python: "length_of_longest_substring" },
    params: ["s"],
    hints: [
      "Consider a window that always holds distinct characters.",
      "When a character repeats, the window's left edge must move past its earlier copy.",
      "Store each character's last index and jump the left edge forward, never backward.",
    ],
    complexity: { time: "O(n)", space: "O(n)" },
    solution: {
      javascript: `function lengthOfLongestSubstring(s) {
  const last = new Map();
  let left = 0;
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    if (last.has(s[i])) left = Math.max(left, last.get(s[i]) + 1);
    last.set(s[i], i);
    best = Math.max(best, i - left + 1);
  }
  return best;
}`,
      python: `def length_of_longest_substring(s):
    last = {}
    left = best = 0
    for i, c in enumerate(s):
        if c in last:
            left = max(left, last[c] + 1)
        last[c] = i
        best = max(best, i - left + 1)
    return best`,
    },
    samples: [t(["abcabcbb"], 3), t(["bbbbb"], 1)],
    hidden: [t([""], 0), t(["pwwkew"], 3), t(["abba"], 2), t(["dvdf"], 3), t(["abcdef"], 6)],
  },
  {
    id: "product-except-self",
    title: "Product of array except self",
    difficulty: "medium",
    topic: "Arrays",
    statement:
      "Return an array where each position holds the product of all other elements. Do not use division, and run in O(n).",
    entry: { javascript: "productExceptSelf", python: "product_except_self" },
    params: ["nums"],
    hints: [
      "Each answer is everything to the left times everything to the right.",
      "You can build running products from both ends.",
      "Fill the result with prefix products, then walk backwards multiplying in a running suffix product.",
    ],
    complexity: { time: "O(n)", space: "O(1)" },
    solution: {
      javascript: `function productExceptSelf(nums) {
  const out = new Array(nums.length).fill(1);
  for (let i = 1; i < nums.length; i++) out[i] = out[i - 1] * nums[i - 1];
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    out[i] *= right;
    right *= nums[i];
  }
  return out;
}`,
      python: `def product_except_self(nums):
    out = [1] * len(nums)
    for i in range(1, len(nums)):
        out[i] = out[i - 1] * nums[i - 1]
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out`,
    },
    samples: [t([[1, 2, 3, 4]], [24, 12, 8, 6]), t([[-1, 1, 0, -3, 3]], [0, 0, 9, 0, 0])],
    hidden: [
      t([[2, 3]], [3, 2]),
      t([[0, 0]], [0, 0]),
      t([[5, 1, 1]], [1, 5, 5]),
      t([[-2, -3, 4]], [-12, -8, 6]),
      t([[10, 3, 5, 6, 2]], [180, 600, 360, 300, 900]),
    ],
  },
  {
    id: "number-of-islands",
    title: "Number of islands",
    difficulty: "medium",
    topic: "Graphs",
    statement:
      'The grid contains "1" for land and "0" for water. Return the number of islands, where land connects up, down, left and right.',
    entry: { javascript: "numIslands", python: "num_islands" },
    params: ["grid"],
    hints: [
      "Each island is a connected group of cells.",
      "When you find unvisited land, explore everything connected to it before moving on.",
      "Count a new island on each unvisited land cell, then flood-fill it with DFS or BFS.",
    ],
    complexity: { time: "O(rows × cols)", space: "O(rows × cols)" },
    solution: {
      javascript: `function numIslands(grid) {
  const seen = new Set();
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== "1" || seen.has(r + "," + c)) continue;
      count++;
      const stack = [[r, c]];
      while (stack.length) {
        const [y, x] = stack.pop();
        if (grid[y]?.[x] !== "1" || seen.has(y + "," + x)) continue;
        seen.add(y + "," + x);
        stack.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
      }
    }
  }
  return count;
}`,
      python: `def num_islands(grid):
    seen = set()
    count = 0
    for r in range(len(grid)):
        for c in range(len(grid[r])):
            if grid[r][c] != "1" or (r, c) in seen:
                continue
            count += 1
            stack = [(r, c)]
            while stack:
                y, x = stack.pop()
                if not (0 <= y < len(grid) and 0 <= x < len(grid[y])):
                    continue
                if grid[y][x] != "1" or (y, x) in seen:
                    continue
                seen.add((y, x))
                stack.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    return count`,
    },
    samples: [
      t([[["1", "1", "0"], ["1", "0", "0"], ["0", "0", "1"]]], 2),
      t([[["1", "1", "1"], ["1", "1", "1"]]], 1),
    ],
    hidden: [
      t([[]], 0),
      t([[["0"]]], 0),
      t([[["1", "0", "1", "0", "1"]]], 3),
      t([[["1", "0"], ["0", "1"]]], 2),
      t([[["1", "1", "1"], ["0", "0", "1"], ["1", "1", "1"]]], 1),
    ],
  },
  {
    id: "coin-change",
    title: "Coin change",
    difficulty: "medium",
    topic: "Dynamic programming",
    statement:
      "Given coin values with unlimited supply, return the fewest coins that make the amount, or -1 if it cannot be made.",
    entry: { javascript: "coinChange", python: "coin_change" },
    params: ["coins", "amount"],
    hints: [
      "Taking the largest coin first can give the wrong answer.",
      "The best way to make an amount builds on the best way to make smaller amounts.",
      "Fill best[a] for a from 1 to amount as 1 + the minimum of best[a - coin].",
    ],
    complexity: { time: "O(amount × coins)", space: "O(amount)" },
    solution: {
      javascript: `function coinChange(coins, amount) {
  const best = new Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a) best[a] = Math.min(best[a], best[a - coin] + 1);
    }
  }
  return best[amount] === Infinity ? -1 : best[amount];
}`,
      python: `def coin_change(coins, amount):
    best = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                best[a] = min(best[a], best[a - coin] + 1)
    return -1 if best[amount] == float("inf") else best[amount]`,
    },
    samples: [t([[1, 2, 5], 11], 3), t([[2], 3], -1)],
    hidden: [
      t([[1], 0], 0),
      t([[1], 2], 2),
      t([[1, 3, 4], 6], 2),
      t([[5, 7], 1], -1),
      t([[186, 419, 83, 408], 6249], 20),
    ],
  },
  {
    id: "trapping-rain-water",
    title: "Trapping rain water",
    difficulty: "hard",
    topic: "Two pointers",
    statement:
      "heights describes an elevation map with bars of width 1. Return how much water is trapped after rain.",
    entry: { javascript: "trap", python: "trap" },
    params: ["heights"],
    hints: [
      "The water above a bar depends on the tallest bar on each side.",
      "It is the smaller of those two maxima, minus the bar's own height.",
      "Move two pointers inward from the ends, always advancing the side with the smaller maximum.",
    ],
    complexity: { time: "O(n)", space: "O(1)" },
    solution: {
      javascript: `function trap(heights) {
  let left = 0;
  let right = heights.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;
  while (left < right) {
    leftMax = Math.max(leftMax, heights[left]);
    rightMax = Math.max(rightMax, heights[right]);
    if (leftMax < rightMax) water += leftMax - heights[left++];
    else water += rightMax - heights[right--];
  }
  return water;
}`,
      python: `def trap(heights):
    left, right = 0, len(heights) - 1
    left_max = right_max = water = 0
    while left < right:
        left_max = max(left_max, heights[left])
        right_max = max(right_max, heights[right])
        if left_max < right_max:
            water += left_max - heights[left]
            left += 1
        else:
            water += right_max - heights[right]
            right -= 1
    return water`,
    },
    samples: [t([[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], 6), t([[4, 2, 0, 3, 2, 5]], 9)],
    hidden: [t([[]], 0), t([[3]], 0), t([[1, 2, 3]], 0), t([[3, 0, 3]], 3), t([[5, 2, 1, 2, 1, 5]], 14)],
  },
];

export const findProblem = (id: string) => PROBLEMS.find((p) => p.id === id);
