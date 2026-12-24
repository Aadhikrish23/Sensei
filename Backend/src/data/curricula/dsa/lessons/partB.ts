import type { Lesson } from "../../lesson.types.js";

// Lessons for trees, tries, heap and backtracking. Same format as lessons.ts.

export const LESSONS_B: Record<string, Lesson> = {
  trees: {
    title: "Trees",
    minutes: 10,
    intro:
      "A tree problem is almost always a small question asked at every node. Ask each child, combine the two answers, and pass the result up.",
    blocks: [
      { t: "h", text: "How it is built: the depth of a tree" },
      {
        t: "p",
        text: "The depth of an empty tree is 0. The depth of any other tree is one more than the deeper of its two children. That one sentence is the whole solution.",
      },
      {
        t: "code",
        lang: "python",
        text: "def max_depth(node):\n    if node is None:             # the base case: an empty tree\n        return 0\n    left = max_depth(node.left)\n    right = max_depth(node.right)\n    return 1 + max(left, right)  # combine the children's answers",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "Every subtree is a tree too. If the function is right for the children, it is right for the node. The base case stops the recursion at the empty children below the leaves. Each node is visited once, so the cost is O(n) time and O(h) stack, where h is the height.",
      },
      { t: "h", text: "The four visit orders" },
      {
        t: "table",
        caption: "For the tree with root 2, left child 1 and right child 3",
        head: ["Order", "Rule", "Result"],
        rows: [
          ["Preorder", "Node, left, right", "2, 1, 3"],
          ["Inorder", "Left, node, right", "1, 2, 3"],
          ["Postorder", "Left, right, node", "1, 3, 2"],
          ["Level order", "A queue, one level at a time", "2, 1, 3"],
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "from collections import deque\n\ndef level_order(root):\n    if not root:\n        return []\n    out, q = [], deque([root])\n    while q:\n        level = []\n        for _ in range(len(q)):  # only the nodes of this level\n            node = q.popleft()\n            level.append(node.val)\n            if node.left:\n                q.append(node.left)\n            if node.right:\n                q.append(node.right)\n        out.append(level)\n    return out",
      },
      { t: "h", text: "When to reach for each idea" },
      {
        t: "list",
        items: [
          "The answer for a node depends on its children: recurse, then combine (postorder).",
          "The answer depends on the path from the root: pass a value down as an argument.",
          "The question is about levels or 'the first one you see': use a queue.",
          "The tree is a binary search tree: use the order to skip half the tree.",
        ],
      },
      { t: "h", text: "Four shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Return one thing up",
            text: "Height, size, or whether two trees match. Example: Maximum Depth, Same Tree.",
          },
          {
            title: "Return up, record on the side",
            text: "Return the best single branch, but keep a global best that may bend through the node. Example: Diameter, Maximum Path Sum.",
          },
          {
            title: "Pass down",
            text: "Carry the biggest value so far, or the allowed range. Example: Count Good Nodes, Validate BST.",
          },
          {
            title: "Search tree order",
            text: "Smaller left, bigger right. Inorder gives sorted values. Example: Kth Smallest, Lowest Common Ancestor of a BST.",
          },
        ],
      },
      { t: "h", text: "Validating a search tree" },
      {
        t: "p",
        text: "Checking only a node against its own children is not enough. A value deep in the left side must still be smaller than the root. Pass the allowed range down instead.",
      },
      {
        t: "code",
        lang: "python",
        text: "def is_valid(node, low=float('-inf'), high=float('inf')):\n    if node is None:\n        return True\n    if not (low < node.val < high):\n        return False\n    return (is_valid(node.left, low, node.val) and\n            is_valid(node.right, node.val, high))",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting the empty-tree base case, so the code reads .left of None.",
          "Checking a BST node only against its direct children.",
          "Mixing up 'return to the parent' with 'the global best' in path-sum problems.",
          "Reading len(q) after you start adding the next level, which merges two levels.",
        ],
      },
    ],
    quiz: [
      {
        q: "Which visit order lists the values of a binary search tree in sorted order?",
        options: ["Preorder", "Postorder", "Inorder", "Level order"],
        answer: 2,
        why: "Inorder visits the left side, then the node, then the right side. In a BST that is smallest to biggest.",
      },
      {
        q: "In Diameter of Binary Tree, what does the recursive function return to its parent?",
        options: [
          "The height of the node's subtree",
          "The diameter found so far",
          "The number of nodes",
          "Left height plus right height",
        ],
        answer: 0,
        why: "A parent can extend only one branch, so it needs the height. Left plus right height is recorded in a separate best value.",
      },
      {
        q: "What data structure does level order traversal use?",
        options: ["A stack", "A queue", "A hash set", "A heap"],
        answer: 1,
        why: "A queue gives first in, first out, so nodes leave in the same order their levels were reached.",
      },
      {
        q: "To validate a BST, what do you pass down to each child?",
        options: [
          "The depth of the node",
          "Only the value of the direct parent",
          "The count of nodes seen",
          "The lowest and highest allowed value",
        ],
        answer: 3,
        why: "Every ancestor limits a node, not just its parent. The range collects all of those limits.",
      },
    ],
  },

  tries: {
    title: "Tries",
    minutes: 8,
    intro:
      "A trie stores words letter by letter. Words that start the same share the same path, so you can ask 'does any word start with this?' in as many steps as the prefix has letters.",
    blocks: [
      { t: "h", text: "How it is built: cat, car and cart" },
      {
        t: "p",
        text: "Each node holds a map from letter to child, and a flag that says 'a word ends here'. The three words share the path c, a. Then 't' goes one way and 'r' another, and 'cart' adds one more node after 'car'.",
      },
      {
        t: "table",
        caption: "The nodes after inserting cat, car and cart",
        head: ["Path", "Children", "Word ends here?"],
        rows: [
          ["(root)", "c", "No"],
          ["c", "a", "No"],
          ["ca", "t, r", "No"],
          ["cat", "(none)", "Yes"],
          ["car", "t", "Yes"],
          ["cart", "(none)", "Yes"],
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "class Node:\n    def __init__(self):\n        self.kids = {}       # letter -> Node\n        self.end = False     # a word ends here\n\nclass Trie:\n    def __init__(self):\n        self.root = Node()\n\n    def insert(self, word):\n        cur = self.root\n        for ch in word:\n            cur = cur.kids.setdefault(ch, Node())\n        cur.end = True\n\n    def _walk(self, s):\n        cur = self.root\n        for ch in s:\n            if ch not in cur.kids:\n                return None\n            cur = cur.kids[ch]\n        return cur\n\n    def search(self, word):\n        node = self._walk(word)\n        return node is not None and node.end\n\n    def starts_with(self, prefix):\n        return self._walk(prefix) is not None",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "Walking a word costs one step per letter, however many words are stored. A shared start is stored once. The end flag is what tells 'car' (a word) apart from 'ca' (only a prefix).",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "You ask many prefix questions against the same word list.",
          "You want to stop a search early once no word can start this way.",
          "You match many words against one text or grid at the same time.",
        ],
      },
      { t: "h", text: "Two shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Build a trie",
            text: "Insert, search, starts-with. A wildcard '.' means: try every child. Example: Implement Trie, Add and Search Words.",
          },
          {
            title: "Search with a trie",
            text: "Walk the trie alongside another search, and stop when the trie has no child. Example: Word Search II, Extra Characters in a String.",
          },
        ],
      },
      { t: "h", text: "The wildcard search" },
      {
        t: "code",
        lang: "python",
        text: "def match(node, word, i):\n    if i == len(word):\n        return node.end\n    ch = word[i]\n    if ch == '.':\n        return any(match(kid, word, i + 1) for kid in node.kids.values())\n    if ch not in node.kids:\n        return False\n    return match(node.kids[ch], word, i + 1)",
      },
      {
        t: "table",
        caption: "What it costs, for a word of length m",
        head: ["Operation", "Time"],
        rows: [
          ["Insert", "O(m)"],
          ["Search a whole word", "O(m)"],
          ["Starts with a prefix", "O(m)"],
          ["Search with '.' wildcards", "Up to 26 choices per '.'"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting the end flag, so every prefix counts as a word.",
          "In Word Search II, restarting a trie walk from the root for each cell path instead of moving down with the grid search.",
          "Finding the same word twice in Word Search II. Clear its end flag once it is found.",
        ],
      },
    ],
    quiz: [
      {
        q: "The trie holds only 'cart'. Why does search('car') return False?",
        options: [
          "The node for 'car' does not exist",
          "The end flag at 'car' is not set",
          "'car' is longer than the root",
          "Search only checks prefixes",
        ],
        answer: 1,
        why: "The path c, a, r exists because 'cart' uses it, but no word ends there, so the flag is False.",
      },
      {
        q: "What does a trie lookup cost for a word of length m?",
        options: ["O(m)", "O(log n)", "O(n)", "O(n \u00b7 m)"],
        answer: 0,
        why: "You take one step per letter. The number of stored words does not matter.",
      },
      {
        q: "In Add and Search Words, what do you do at a '.'?",
        options: [
          "Skip the letter",
          "Return False",
          "Try every child of the current node",
          "Restart the search from the root node",
        ],
        answer: 2,
        why: "A dot can be any letter, so every child is a possible path. The search returns True if any of them matches.",
      },
      {
        q: "Why does Word Search II put all the words in a trie?",
        options: [
          "To sort the words",
          "So each word gets its own separate grid search that can run on a different thread and finish sooner",
          "To avoid using recursion",
          "So one grid search checks every word at once and stops when no word fits",
        ],
        answer: 3,
        why: "The grid walk moves down the trie with it. When the trie has no child for the next letter, no word can continue, so that path stops.",
      },
    ],
  },

  heap: {
    title: "Heap / Priority Queue",
    minutes: 9,
    intro:
      "A heap always hands you the smallest item next, in O(log n) per push or pop. Use it when you keep asking 'what is the best item right now?' while items keep arriving.",
    blocks: [
      { t: "h", text: "How it is stored: a tree inside a list" },
      {
        t: "p",
        text: "A heap is a list. The children of index i sit at 2i + 1 and 2i + 2. Every parent is no bigger than its children, so the smallest item is always at index 0. Step through the parent and child links.",
      },
      {
        t: "trace",
        label: "Min-heap 1, 3, 2, 7, 4, 5",
        values: [1, 3, 2, 7, 4, 5],
        steps: [
          {
            pointers: { i: 0, L: 1, R: 2 },
            hit: [0],
            text: "The root, 1, is the smallest. Its children are at 1 and 2: values 3 and 2. Both are bigger.",
          },
          {
            pointers: { i: 1, L: 3, R: 4 },
            text: "Index 1 holds 3. Its children are at 3 and 4: values 7 and 4. Both are bigger.",
          },
          {
            pointers: { i: 2, L: 5 },
            text: "Index 2 holds 2. Its one child is at 5: value 5. Bigger again, so the rule holds everywhere.",
          },
          {
            pointers: { i: 5 },
            text: "Push a new item: it goes at the end, then swaps with its parent at (i - 1) // 2 while it is smaller. That is at most one swap per level, O(log n).",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "import heapq\n\ndef kth_largest(nums, k):\n    heap = []                     # min-heap of the k largest so far\n    for n in nums:\n        heapq.heappush(heap, n)\n        if len(heap) > k:\n            heapq.heappop(heap)     # drop the smallest of them\n    return heap[0]                # the smallest of the k largest",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "The heap only promises that the root is the smallest. It does not keep everything sorted, which is why it is cheaper than sorting. For the k largest, keep a min-heap of size k: its root is the weakest of the winners, and it is the one to drop.",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "You want the k largest, smallest or closest items.",
          "Data arrives as a stream and you need the best so far.",
          "You schedule tasks and always run the most urgent or most valuable next.",
          "You merge several sorted lists.",
        ],
      },
      { t: "h", text: "Three shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Top K",
            text: "A heap of size k. Example: Kth Largest in a Stream, K Closest Points.",
          },
          {
            title: "Two heaps",
            text: "A max-heap for the lower half and a min-heap for the upper half. Example: Find Median from Data Stream.",
          },
          {
            title: "Scheduling and greedy",
            text: "Sort by time, push what is ready, pop the best. Example: Task Scheduler, IPO, Reorganize String.",
          },
        ],
      },
      { t: "h", text: "Python has only a min-heap" },
      {
        t: "p",
        text: "heapq always pops the smallest. For a max-heap, push the negative value and flip the sign when you pop. Push tuples to sort by several keys, like (distance, x, y).",
      },
      {
        t: "code",
        lang: "python",
        text: "stones = [-s for s in stones]   # negate for a max-heap\nheapq.heapify(stones)            # O(n)\nbiggest = -heapq.heappop(stones)",
      },
      {
        t: "table",
        caption: "What it costs",
        head: ["Operation", "Time"],
        rows: [
          ["Look at the smallest", "O(1)"],
          ["Push or pop", "O(log n)"],
          ["Build from a list (heapify)", "O(n)"],
          ["Top k of n items with a size-k heap", "O(n log k)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Using a max-heap for the k largest: you then pop the winners, not the losers.",
          "Forgetting to negate values when you need a max-heap in Python.",
          "Expecting the heap list to be sorted. Only index 0 is certain.",
          "Taking square roots for distances when comparing squared distances is enough.",
        ],
      },
    ],
    quiz: [
      {
        q: "In a heap stored as a list, where are the children of index 3?",
        options: ["4 and 5", "6 and 7", "7 and 8", "1 and 2"],
        answer: 2,
        why: "The children of i are at 2i + 1 and 2i + 2, which is 7 and 8 for i = 3.",
      },
      {
        q: "To keep only the k largest items of a stream, which heap do you use?",
        options: [
          "A min-heap of size k",
          "A max-heap of size k",
          "A max-heap of every item",
          "Two heaps of size k",
        ],
        answer: 0,
        why: "The min-heap's root is the smallest of the k winners. When a new item arrives, that root is the one to drop.",
      },
      {
        q: "How do you get a max-heap from Python's heapq?",
        options: [
          "Call heapq.maxheap()",
          "Pop from the end of the list",
          "Sort the list in reverse before each heappush and heappop",
          "Push negated values and negate again on pop",
        ],
        answer: 3,
        why: "heapq only gives the smallest. The smallest negative number is the largest original number.",
      },
      {
        q: "Find Median from Data Stream uses two heaps. What do they hold?",
        options: [
          "Even and odd numbers",
          "The lower half in a max-heap and the upper half in a min-heap",
          "The older half in a min-heap and the newer half in another min-heap",
          "Positive and negative numbers",
        ],
        answer: 1,
        why: "The two roots are the middle values. Keep the sizes within one of each other and the median is one or both roots.",
      },
    ],
  },

  backtracking: {
    title: "Backtracking",
    minutes: 10,
    intro:
      "Backtracking builds an answer one choice at a time. After each choice it explores further, then undoes the choice and tries the next one. It lists every option without missing or repeating any.",
    blocks: [
      { t: "h", text: "How it is built: every subset of 1, 2, 3" },
      {
        t: "p",
        text: "Each number is either in the subset or not. Walk the numbers in order and decide for each: take it, explore, then remove it and explore the other way. Here is one branch of that search. The highlighted cells are the current subset.",
      },
      {
        t: "trace",
        label: "Numbers 1, 2, 3: following the 'take' branches, then backing up",
        values: [1, 2, 3],
        steps: [
          {
            pointers: { i: 0 },
            hit: [0],
            text: "Take 1. The current subset is [1].",
          },
          {
            pointers: { i: 1 },
            hit: [0, 1],
            text: "Take 2. The subset is [1, 2].",
          },
          {
            pointers: { i: 2 },
            hit: [0, 1, 2],
            text: "Take 3. The subset is [1, 2, 3]. No numbers are left, so record it.",
          },
          {
            pointers: { i: 2 },
            hit: [0, 1],
            text: "Undo: remove 3. Now skip it. The subset [1, 2] is recorded.",
          },
          {
            pointers: { i: 1 },
            hit: [0],
            text: "Back up again: remove 2. Now try the branch without 2, which gives [1, 3] and [1].",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def subsets(nums):\n    out, path = [], []\n\n    def go(i):\n        if i == len(nums):\n            out.append(path[:])   # copy: path keeps changing\n            return\n        path.append(nums[i])      # take\n        go(i + 1)\n        path.pop()                # undo\n        go(i + 1)                 # skip\n\n    go(0)\n    return out",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "The choices form a tree. Each path from the top to a leaf is one answer, and the search walks every path exactly once. Undoing a choice puts the shared state back the way the parent left it, so one list serves every branch.",
      },
      { t: "h", text: "The template" },
      {
        t: "list",
        items: [
          "If the current state is a full answer, record a copy and return.",
          "For each choice still allowed: make it, recurse, undo it.",
          "Cut a branch early as soon as it cannot lead to an answer.",
        ],
      },
      { t: "h", text: "Four shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Combinations",
            text: "Pass a start index so you only pick later items. Pass i (not i + 1) when an item may be reused. Example: Combinations, Combination Sum.",
          },
          {
            title: "Permutations",
            text: "Every order. Keep a 'used' set so each item appears once. Example: Permutations.",
          },
          {
            title: "Build a string",
            text: "Add a piece only while the string stays valid. Example: Generate Parentheses, Palindrome Partitioning.",
          },
          {
            title: "Grids and boards",
            text: "Mark a cell or column as taken, recurse, then unmark. Example: Word Search, N-Queens.",
          },
        ],
      },
      { t: "h", text: "Skipping duplicates" },
      {
        t: "p",
        text: "With repeated numbers, sort first. Then at one level of the search, skip a number that equals the one just before it. Picking the same value twice at the same level would build the same answer twice.",
      },
      {
        t: "code",
        lang: "python",
        text: "nums.sort()\n\ndef go(start, path):\n    out.append(path[:])\n    for j in range(start, len(nums)):\n        if j > start and nums[j] == nums[j - 1]:\n            continue              # same value at the same level\n        path.append(nums[j])\n        go(j + 1, path)\n        path.pop()",
      },
      {
        t: "table",
        caption: "How many answers there are, for n items",
        head: ["Problem", "Answers", "Time"],
        rows: [
          ["Subsets", "2\u207f", "O(n \u00b7 2\u207f)"],
          ["Permutations", "n!", "O(n \u00b7 n!)"],
          ["Combinations of size k", "n choose k", "O(k \u00b7 n choose k)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Appending path itself instead of a copy, so every saved answer ends up empty.",
          "Forgetting to undo a choice, so it leaks into the next branch.",
          "Skipping duplicates with j > 0 instead of j > start, which drops valid answers.",
          "In grid search, forgetting to unmark a cell on the way back.",
        ],
      },
    ],
    quiz: [
      {
        q: "Why does the subsets code append path[:] and not path?",
        options: [
          "path[:] is faster",
          "path keeps changing, so the saved answer must be a copy",
          "path is a tuple",
          "Appending path would store only its first element, not the whole list",
        ],
        answer: 1,
        why: "Every branch shares one list. Without a copy, all saved answers point at that list and end up the same.",
      },
      {
        q: "In Combination Sum a number may be used again. What do you pass to the next call?",
        options: ["The same index i", "i + 1", "0", "len(nums)"],
        answer: 0,
        why: "Passing i lets the next call pick the same number again, while still never going back to earlier numbers.",
      },
      {
        q: "How many subsets does a list of 4 different numbers have?",
        options: ["4", "8", "24", "16"],
        answer: 3,
        why: "Each number is in or out: 2 \u00d7 2 \u00d7 2 \u00d7 2 = 16, counting the empty subset.",
      },
      {
        q: "In Subsets II the input is sorted. When do you skip nums[j]?",
        options: [
          "When it is negative",
          "When j is the last index",
          "When j > start and nums[j] equals nums[j - 1]",
          "When nums[j] already appears anywhere in path or in an earlier answer",
        ],
        answer: 2,
        why: "The same value picked twice at one level gives the same subsets. Deeper levels may still use it, which j > start allows.",
      },
    ],
  },
};
