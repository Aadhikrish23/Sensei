// The 18 groups of the DSA course, in the order to learn them, and how each
// group's problems split by the shape of their solution. The problem list is
// NeetCode 250 (neetcode250.json): names, difficulty and links only. The short
// notes and everything else here are written for Sensei.
// tests/dsa.test.ts checks that every problem appears exactly once.

export type Entry = [slug: string, note: string];

export type ShapeDef = { name: string; about: string; problems: Entry[] };

export type GroupDef = {
  id: string;
  name: string;
  // The group's name in neetcode250.json.
  source: string;
  about: string;
  shapes: ShapeDef[];
};

// LeetCode asks for a subscription on these; NeetCode's page is free.
export const PREMIUM = new Set([
  "encode-and-decode-strings",
  "walls-and-gates",
  "graph-valid-tree",
  "number-of-connected-components-in-an-undirected-graph",
  "alien-dictionary",
  "meeting-rooms",
  "meeting-rooms-ii",
]);

export const GROUPS: GroupDef[] = [
  {
    id: "arrays-hashing",
    name: "Arrays & Hashing",
    source: "Arrays & Hashing",
    about: "Look things up fast: counts, sets and maps.",
    shapes: [
      {
        name: "Hash maps and sets",
        about: "Remember what you have seen so each check is one lookup.",
        problems: [
          ["contains-duplicate", "A set remembers what you have already seen."],
          ["valid-anagram", "Two words match when their letter counts match."],
          ["two-sum", "Store each number's index, then look up what is missing."],
          ["group-anagrams", "Build a key that is the same for every anagram."],
          ["top-k-frequent-elements", "Count first, then pick the biggest counts."],
          ["longest-consecutive-sequence", "Only start counting at the start of a run."],
          ["valid-sudoku", "One set for each row, column and box."],
        ],
      },
      {
        name: "Prefix sums and counting",
        about: "Precompute totals so a range or a candidate is answered at once.",
        problems: [
          ["majority-element", "A running count that cancels out different values."],
          ["majority-element-ii", "At most two values can win, so keep two counters."],
          ["product-of-array-except-self", "Products from the left, then from the right."],
          ["subarray-sum-equals-k", "Prefix sums plus a count of earlier sums."],
          ["range-sum-query-2d-immutable", "Precompute sums over rectangles from the corner."],
        ],
      },
      {
        name: "In-place and array tricks",
        about: "Work inside the array you are given.",
        problems: [
          ["concatenation-of-array", "Index with i modulo n, or copy the array twice."],
          ["longest-common-prefix", "Compare the words column by column."],
          ["remove-element", "Write the values you keep towards the front."],
          ["sort-colors", "Three regions, filled in one pass."],
          ["best-time-to-buy-and-sell-stock-ii", "Add up every step that goes up."],
          ["first-missing-positive", "Use the array itself as the lookup table."],
          ["encode-and-decode-strings", "Store each length so any character is safe."],
        ],
      },
      {
        name: "Build the structure",
        about: "Write the data structure or algorithm yourself.",
        problems: [
          ["design-hashset", "Buckets, and a way to handle two keys in one bucket."],
          ["design-hashmap", "Same buckets, now each entry also holds a value."],
          ["sort-an-array", "Write merge sort or heap sort; avoid the slow cases."],
        ],
      },
    ],
  },
  {
    id: "two-pointers",
    name: "Two Pointers",
    source: "Two Pointers",
    about: "Walk an array from both ends, or with a reader and a writer.",
    shapes: [
      {
        name: "Opposite ends",
        about: "Start at both ends and move inward.",
        problems: [
          ["reverse-string", "Swap the ends, move inward, stop when they meet."],
          ["valid-palindrome", "Skip anything that is not a letter or digit."],
          ["valid-palindrome-ii", "On the first mismatch, try skipping either side."],
          ["two-sum-ii-input-array-is-sorted", "The lesson example: the sum says which end to move."],
          ["container-with-most-water", "Move the shorter wall; the taller one cannot do better."],
          ["boats-to-save-people", "Sort, then pair the heaviest with the lightest."],
          ["rotate-array", "Reversing the whole array and its parts rotates it."],
          ["trapping-rain-water", "Track the tallest wall seen from each side."],
        ],
      },
      {
        name: "Reader and writer",
        about: "Both pointers move forward: one scans, one writes.",
        problems: [
          ["merge-strings-alternately", "Take one letter from each, then the leftovers."],
          ["merge-sorted-array", "Fill from the back so nothing is overwritten."],
          ["remove-duplicates-from-sorted-array", "Write only when the value changes."],
        ],
      },
      {
        name: "Sort, then squeeze",
        about: "Fix one number, then run two pointers over the rest.",
        problems: [
          ["3sum", "Sort first. Skip repeated values or answers repeat."],
          ["4sum", "Two fixed numbers, then two pointers."],
        ],
      },
    ],
  },
  {
    id: "sliding-window",
    name: "Sliding Window",
    source: "Sliding Window",
    about: "Keep a moving range and update it as it slides.",
    shapes: [
      {
        name: "Window of a fixed size",
        about: "The window always has the same length; slide it one step at a time.",
        problems: [
          ["contains-duplicate-ii", "Keep the last k values in a set."],
          ["permutation-in-string", "Compare letter counts of a window of fixed length."],
          ["find-k-closest-elements", "The answer is a window of k; find where it starts."],
          ["sliding-window-maximum", "A queue that keeps only possible maximums."],
        ],
      },
      {
        name: "Grow, shrink and track",
        about: "Expand on the right; shrink from the left when the window is invalid.",
        problems: [
          ["best-time-to-buy-and-sell-stock", "Remember the lowest price so far."],
          ["longest-substring-without-repeating-characters", "Shrink from the left until no letter repeats."],
          ["longest-repeating-character-replacement", "Window size minus the most common letter is the cost."],
          ["minimum-size-subarray-sum", "Shrink as long as the sum is still enough."],
          ["minimum-window-substring", "Track how many needed letters are still missing."],
        ],
      },
    ],
  },
  {
    id: "stack",
    name: "Stack",
    source: "Stack",
    about: "Last in, first out: matching pairs and next-greater problems.",
    shapes: [
      {
        name: "A plain stack",
        about: "Push what is open or pending; pop when something closes it.",
        problems: [
          ["baseball-game", "Each rule only touches the last one or two scores."],
          ["valid-parentheses", "Every closer must match the latest opener."],
          ["evaluate-reverse-polish-notation", "Push numbers; an operator pops two."],
          ["simplify-path", "Push folder names; '..' pops."],
          ["decode-string", "Push the text and the count when you meet a bracket."],
          ["asteroid-collision", "Pop while the top one loses the collision."],
        ],
      },
      {
        name: "Monotonic stack",
        about: "Keep the stack sorted so the next greater value is found as you pop.",
        problems: [
          ["daily-temperatures", "Store indices still waiting for a warmer day."],
          ["online-stock-span", "Pop everything not bigger than today."],
          ["car-fleet", "Sort by position; a slower car ahead blocks the next."],
          ["largest-rectangle-in-histogram", "Pop a bar when a shorter one arrives."],
        ],
      },
      {
        name: "Design with stacks and queues",
        about: "Build one structure from another, or add a feature to a stack.",
        problems: [
          ["implement-stack-using-queues", "Rotate the queue after each push."],
          ["implement-queue-using-stacks", "Two stacks; move only when the output is empty."],
          ["min-stack", "Store the minimum so far next to each value."],
          ["maximum-frequency-stack", "A stack for each frequency."],
        ],
      },
    ],
  },
  {
    id: "binary-search",
    name: "Binary Search",
    source: "Binary Search",
    about: "Halve the search space, on arrays and on answers.",
    shapes: [
      {
        name: "Search a sorted list",
        about: "The classic: compare with the middle and discard half.",
        problems: [
          ["binary-search", "Keep an invariant about where the target can be."],
          ["search-insert-position", "When not found, the final left pointer is the answer."],
          ["guess-number-higher-or-lower", "The guess function plays the role of the comparison."],
          ["search-a-2d-matrix", "Treat the grid as one sorted list."],
          ["time-based-key-value-store", "Timestamps arrive sorted; search for the latest one."],
        ],
      },
      {
        name: "Rotated arrays and partitions",
        about: "Half of the array is still sorted; use that to decide.",
        problems: [
          ["find-minimum-in-rotated-sorted-array", "Compare the middle with the right end."],
          ["search-in-rotated-sorted-array", "Work out which half is sorted, then check it."],
          ["search-in-rotated-sorted-array-ii", "Duplicates can hide which half is sorted."],
          ["find-in-mountain-array", "Find the peak, then search both sides."],
          ["median-of-two-sorted-arrays", "Binary search how to split the smaller array."],
        ],
      },
      {
        name: "Search on the answer",
        about: "Binary search the value you want, checking each guess is feasible.",
        problems: [
          ["sqrtx", "Search the number whose square fits."],
          ["koko-eating-bananas", "Search the speed; check the hours it takes."],
          ["capacity-to-ship-packages-within-d-days", "Search the capacity; count the days."],
          ["split-array-largest-sum", "Search the largest sum allowed; count the pieces."],
        ],
      },
    ],
  },
  {
    id: "linked-list",
    name: "Linked List",
    source: "Linked List",
    about: "Rewire pointers: reverse, merge, find cycles.",
    shapes: [
      {
        name: "Reverse and rewire",
        about: "Change the next pointers carefully, one node at a time.",
        problems: [
          ["reverse-linked-list", "Keep previous, current and next while you flip."],
          ["reverse-linked-list-ii", "Reverse only the middle, then reconnect the ends."],
          ["reverse-nodes-in-k-group", "Reverse a block of k, then link it to the next."],
          ["reorder-list", "Find the middle, reverse the second half, then weave."],
          ["remove-nth-node-from-end-of-list", "Keep two pointers n apart."],
        ],
      },
      {
        name: "Merge and combine",
        about: "Walk several lists together and build a new one.",
        problems: [
          ["merge-two-sorted-lists", "A dummy head makes the first node ordinary."],
          ["add-two-numbers", "Digits are already in order for adding; carry along."],
          ["merge-k-sorted-lists", "A heap, or merge the lists in pairs."],
        ],
      },
      {
        name: "Fast and slow pointers",
        about: "One pointer moves twice as fast; they meet inside a cycle.",
        problems: [
          ["linked-list-cycle", "If there is a cycle, the fast one catches the slow one."],
          ["find-the-duplicate-number", "Treat the values as next pointers."],
        ],
      },
      {
        name: "Copy and design",
        about: "Combine a linked list with a map or an array.",
        problems: [
          ["copy-list-with-random-pointer", "Map each old node to its copy."],
          ["design-circular-queue", "Wrap the indices with modulo."],
          ["lru-cache", "A map plus a doubly linked list."],
          ["lfu-cache", "Group keys by how often they were used."],
        ],
      },
    ],
  },
  {
    id: "trees",
    name: "Trees",
    source: "Trees",
    about: "Recursion over nodes: depth, paths, search trees.",
    shapes: [
      {
        name: "Traversals",
        about: "Visit every node in a set order.",
        problems: [
          ["binary-tree-inorder-traversal", "Left, node, right."],
          ["binary-tree-preorder-traversal", "Node, left, right."],
          ["binary-tree-postorder-traversal", "Left, right, node."],
          ["binary-tree-level-order-traversal", "A queue, one level at a time."],
          ["binary-tree-right-side-view", "The last node of every level."],
        ],
      },
      {
        name: "Recursion on shape and depth",
        about: "Ask each child a question and combine the answers.",
        problems: [
          ["invert-binary-tree", "Swap the two children everywhere."],
          ["maximum-depth-of-binary-tree", "One more than the deeper child."],
          ["same-tree", "Equal values, and equal subtrees on both sides."],
          ["subtree-of-another-tree", "Run 'same tree' from every node."],
          ["balanced-binary-tree", "Return the height, and fail early."],
          ["diameter-of-binary-tree", "At each node, left height plus right height."],
          ["count-good-nodes-in-binary-tree", "Pass the biggest value on the path downward."],
          ["delete-leaves-with-a-given-value", "Fix the children first, then the node."],
          ["house-robber-iii", "Return two answers: with and without this node."],
          ["binary-tree-maximum-path-sum", "A path bends once; return the best single branch."],
        ],
      },
      {
        name: "Binary search trees",
        about: "Smaller values go left, bigger go right.",
        problems: [
          ["lowest-common-ancestor-of-a-binary-search-tree", "Walk down until the two values split."],
          ["insert-into-a-binary-search-tree", "Follow the ordering to the empty spot."],
          ["delete-node-in-a-bst", "Three cases: no child, one child, two children."],
          ["validate-binary-search-tree", "Pass the allowed range down."],
          ["kth-smallest-element-in-a-bst", "In-order visits the values in order."],
        ],
      },
      {
        name: "Build and encode trees",
        about: "Turn a tree into data, or data into a tree.",
        problems: [
          ["construct-binary-tree-from-preorder-and-inorder-traversal", "Preorder gives the root; inorder splits the sides."],
          ["serialize-and-deserialize-binary-tree", "Write a marker for each missing child."],
          ["construct-quad-tree", "Split into four, or stop when all cells match."],
        ],
      },
    ],
  },
  {
    id: "tries",
    name: "Tries",
    source: "Tries",
    about: "Prefix trees for words and autocomplete.",
    shapes: [
      {
        name: "Build a trie",
        about: "One node per letter, shared by words with the same start.",
        problems: [
          ["implement-trie-prefix-tree", "Children by letter, plus an end-of-word flag."],
          ["design-add-and-search-words-data-structure", "A dot means: try every child."],
        ],
      },
      {
        name: "Use a trie",
        about: "A trie answers prefix questions as you search.",
        problems: [
          ["extra-characters-in-a-string", "Dynamic programming over positions, trie for the words."],
          ["word-search-ii", "Search the grid and the trie together."],
        ],
      },
    ],
  },
  {
    id: "heap",
    name: "Heap / Priority Queue",
    source: "Heap / Priority Queue",
    about: "Always get the smallest or largest next.",
    shapes: [
      {
        name: "Top K and streams",
        about: "Keep only the best few items as data arrives.",
        problems: [
          ["kth-largest-element-in-a-stream", "A min-heap of size k."],
          ["last-stone-weight", "A max-heap: smash the two largest."],
          ["kth-largest-element-in-an-array", "Heap of size k, or quickselect."],
          ["k-closest-points-to-origin", "Compare squared distances; no square root."],
          ["find-median-from-data-stream", "Two heaps split the lower and upper halves."],
        ],
      },
      {
        name: "Scheduling with a heap",
        about: "Always pick the next task or event by priority.",
        problems: [
          ["task-scheduler", "Do the most frequent task, then cool it down."],
          ["single-threaded-cpu", "Sort by start time; a heap holds the ready tasks."],
          ["car-pooling", "Sort the stops; track the passengers on board."],
          ["ipo", "Heap of affordable projects; pick the biggest profit."],
          ["design-twitter", "Merge each followee's latest posts with a heap."],
        ],
      },
      {
        name: "Greedy with a max-heap",
        about: "Build the answer one piece at a time from the most available.",
        problems: [
          ["reorganize-string", "Place the most frequent letter that is not the last."],
          ["longest-happy-string", "Take the largest count, but never three in a row."],
        ],
      },
    ],
  },
  {
    id: "backtracking",
    name: "Backtracking",
    source: "Backtracking",
    about: "Try, undo, try again: subsets, permutations, boards.",
    shapes: [
      {
        name: "Subsets and combinations",
        about: "At each item, take it or skip it.",
        problems: [
          ["sum-of-all-subset-xor-totals", "Enumerate every subset, or reason about bits."],
          ["subsets", "Take or skip each number."],
          ["subsets-ii", "Sort, and skip a duplicate at the same depth."],
          ["combinations", "Choose k numbers in increasing order."],
          ["combination-sum", "A number may be reused; keep the start index."],
          ["combination-sum-ii", "Each number once; skip duplicates at the same depth."],
        ],
      },
      {
        name: "Permutations",
        about: "Every ordering; track which items are used.",
        problems: [
          ["permutations", "Mark what is used, or swap into place."],
          ["permutations-ii", "Sort, and skip a duplicate that is not yet used."],
        ],
      },
      {
        name: "Build strings and partitions",
        about: "Grow a string while it stays valid.",
        problems: [
          ["generate-parentheses", "Add '(' while any are left, ')' while it stays valid."],
          ["letter-combinations-of-a-phone-number", "One letter per digit."],
          ["palindrome-partitioning", "Cut only where the left piece is a palindrome."],
          ["word-break-ii", "Try each dictionary word as the next piece."],
        ],
      },
      {
        name: "Grids and boards",
        about: "Place or move step by step; undo when stuck.",
        problems: [
          ["word-search", "Mark a cell as used, then unmark on the way back."],
          ["n-queens", "One queen per row; track columns and diagonals."],
          ["n-queens-ii", "The same search, but only count."],
        ],
      },
      {
        name: "Split into groups",
        about: "Assign each item to a group.",
        problems: [
          ["matchsticks-to-square", "Try each stick on each side; prune early."],
          ["partition-to-k-equal-sum-subsets", "Fill one bucket at a time."],
        ],
      },
    ],
  },
  {
    id: "graphs",
    name: "Graphs",
    source: "Graphs",
    about: "Nodes and edges: search, components, ordering.",
    shapes: [
      {
        name: "Grid search (DFS and BFS)",
        about: "The grid is the graph: each cell links to its neighbours.",
        problems: [
          ["island-perimeter", "Count the sides that touch water or the edge."],
          ["number-of-islands", "Flood each island once and count the floods."],
          ["max-area-of-island", "Count the cells while you flood."],
          ["walls-and-gates", "Start the search from every gate at once."],
          ["rotting-oranges", "Breadth-first from all rotten oranges; count the rounds."],
          ["pacific-atlantic-water-flow", "Search uphill from each ocean."],
          ["surrounded-regions", "Mark the regions that touch the border first."],
        ],
      },
      {
        name: "Build the graph first",
        about: "The graph is hidden in the problem; spell out nodes and edges.",
        problems: [
          ["find-the-town-judge", "Track who trusts and who is trusted."],
          ["verifying-an-alien-dictionary", "Compare neighbouring words by the new order."],
          ["clone-graph", "Map each old node to its copy."],
          ["open-the-lock", "Each combination is a node; BFS to the target."],
          ["evaluate-division", "Equations are weighted edges."],
          ["word-ladder", "Words one letter apart are neighbours."],
        ],
      },
      {
        name: "Order and cycles (topological sort)",
        about: "Tasks with prerequisites: find a valid order or a cycle.",
        problems: [
          ["course-schedule", "Can all prerequisites be met, or is there a cycle?"],
          ["course-schedule-ii", "Output the order, taking nodes with no prerequisites."],
          ["course-schedule-iv", "Track which courses each course depends on."],
          ["minimum-height-trees", "Peel the leaves off layer by layer."],
        ],
      },
      {
        name: "Connected components (union-find)",
        about: "Group nodes that are connected; merge groups as edges arrive.",
        problems: [
          ["graph-valid-tree", "A tree has n minus 1 edges and no cycle."],
          ["number-of-connected-components-in-an-undirected-graph", "Count how many groups remain."],
          ["redundant-connection", "The first edge that joins two nodes already joined."],
          ["accounts-merge", "Accounts sharing an email belong together."],
        ],
      },
    ],
  },
  {
    id: "advanced-graphs",
    name: "Advanced Graphs",
    source: "Advanced Graphs",
    about: "Shortest paths and spanning trees.",
    shapes: [
      {
        name: "Shortest paths",
        about: "Edges have a cost; find the cheapest way.",
        problems: [
          ["network-delay-time", "Dijkstra: the farthest node sets the delay."],
          ["cheapest-flights-within-k-stops", "A limit on stops: use Bellman-Ford rounds."],
          ["path-with-minimum-effort", "Dijkstra where the cost is the biggest step."],
          ["swim-in-rising-water", "Dijkstra where the cost is the highest cell."],
        ],
      },
      {
        name: "Minimum spanning tree",
        about: "Connect every node as cheaply as possible.",
        problems: [
          ["min-cost-to-connect-all-points", "Kruskal's or Prim's algorithm."],
          ["find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree", "Test each edge: forced in, or forced out."],
        ],
      },
      {
        name: "Paths, ordering and union-find",
        about: "Harder variations of traversal, ordering and merging.",
        problems: [
          ["reconstruct-itinerary", "Use every edge once; sort the destinations."],
          ["alien-dictionary", "Letter order edges, then a topological sort."],
          ["build-a-matrix-with-conditions", "Order rows and columns separately."],
          ["greatest-common-divisor-traversal", "Join numbers that share a prime factor."],
        ],
      },
    ],
  },
  {
    id: "dp-1d",
    name: "1-D DP",
    source: "1-D Dynamic Programming",
    about: "Build an answer from smaller answers along a line.",
    shapes: [
      {
        name: "Steps along a line",
        about: "Each answer depends on the one or two before it.",
        problems: [
          ["climbing-stairs", "The answer is the sum of the previous two."],
          ["min-cost-climbing-stairs", "Cheapest way to reach each step."],
          ["n-th-tribonacci-number", "The previous three; keep only three values."],
          ["house-robber", "Skip this house, or take it and skip the last."],
          ["house-robber-ii", "Houses in a circle: run it twice."],
          ["decode-ways", "One digit or two digits at each position."],
          ["integer-break", "The best split of each smaller number."],
        ],
      },
      {
        name: "Choose or skip (knapsack)",
        about: "For each amount, decide which item to use.",
        problems: [
          ["coin-change", "Fewest coins for each amount up to the target."],
          ["perfect-squares", "Coin change where the coins are squares."],
          ["combination-sum-iv", "Count orderings, so loop over amounts first."],
          ["partition-equal-subset-sum", "Can some subset reach half the total?"],
        ],
      },
      {
        name: "Subarrays, subsequences and strings",
        about: "The answer ends at position i; combine them.",
        problems: [
          ["maximum-product-subarray", "Track both the biggest and smallest product."],
          ["longest-increasing-subsequence", "Best length ending at each index."],
          ["word-break", "Can the text up to here be split into words?"],
          ["longest-palindromic-substring", "Expand around each centre."],
          ["palindromic-substrings", "Count palindromes around each centre."],
        ],
      },
      {
        name: "Games",
        about: "Two players pick in turn; each plays their best.",
        problems: [["stone-game-iii", "The best score difference from each position."]],
      },
    ],
  },
  {
    id: "dp-2d",
    name: "2-D DP",
    source: "2-D Dynamic Programming",
    about: "Dynamic programming over grids and two sequences.",
    shapes: [
      {
        name: "Grids",
        about: "Each cell's answer depends on the cell above and to the left.",
        problems: [
          ["unique-paths", "Paths to a cell: from above plus from the left."],
          ["unique-paths-ii", "Obstacles contribute zero paths."],
          ["minimum-path-sum", "The cheaper of the two ways in."],
          ["longest-increasing-path-in-a-matrix", "Memoised search from every cell."],
        ],
      },
      {
        name: "Two strings",
        about: "Compare the first i letters of one with the first j of the other.",
        problems: [
          ["longest-common-subsequence", "Equal letters extend a diagonal; else take the better side."],
          ["edit-distance", "Insert, delete or replace: take the cheapest."],
          ["distinct-subsequences", "Use the letter, or skip it."],
          ["interleaving-string", "Each letter comes from one of two strings."],
          ["regular-expression-matching", "A star repeats the letter before it, or nothing."],
        ],
      },
      {
        name: "Knapsack in two dimensions",
        about: "Items and a target, tracked in a table.",
        problems: [
          ["coin-change-ii", "Count combinations: loop over coins first."],
          ["target-sum", "Each number is plus or minus; count the ways."],
          ["last-stone-weight-ii", "Split the stones into two close sums."],
        ],
      },
      {
        name: "States and games",
        about: "The answer depends on a state as well as a position.",
        problems: [
          ["best-time-to-buy-and-sell-stock-with-cooldown", "States: holding, sold, resting."],
          ["stone-game", "Best score difference over each range."],
          ["stone-game-ii", "The state includes how many piles you may take."],
          ["burst-balloons", "Pick the last balloon to burst in each range."],
        ],
      },
    ],
  },
  {
    id: "greedy",
    name: "Greedy",
    source: "Greedy",
    about: "Take the best local choice and prove it holds.",
    shapes: [
      {
        name: "One running value",
        about: "Sweep once, keeping what you need to decide at each step.",
        problems: [
          ["lemonade-change", "Always give the biggest bills first."],
          ["maximum-subarray", "Drop the running sum when it turns negative."],
          ["maximum-sum-circular-subarray", "Total minus the smallest subarray also counts."],
          ["longest-turbulent-subarray", "Reset when the zigzag breaks."],
          ["valid-parenthesis-string", "Track the lowest and highest open count."],
          ["merge-triplets-to-form-target-triplet", "Ignore any triplet that overshoots."],
        ],
      },
      {
        name: "Jump and reach",
        about: "Track how far you can get.",
        problems: [
          ["jump-game", "Keep the farthest reachable index."],
          ["jump-game-ii", "Count how many times you must extend the reach."],
          ["jump-game-vii", "Keep a window of reachable positions."],
          ["gas-station", "A start fails where the tank first drops below zero."],
        ],
      },
      {
        name: "Group and order",
        about: "Sort or count, then assign in the right order.",
        problems: [
          ["hand-of-straights", "Always start a group at the smallest card."],
          ["dota2-senate", "Each senator bans the next opponent."],
          ["partition-labels", "Cut when you pass the last use of every letter."],
          ["candy", "Pass left to right, then right to left."],
        ],
      },
    ],
  },
  {
    id: "intervals",
    name: "Intervals",
    source: "Intervals",
    about: "Merge, insert and schedule ranges.",
    shapes: [
      {
        name: "Merge and insert",
        about: "Sort by start, then compare each range with the last.",
        problems: [
          ["insert-interval", "Add ranges before, merge the overlapping, add after."],
          ["merge-intervals", "Extend the last range while the next one overlaps."],
          ["non-overlapping-intervals", "Keep the interval that ends earliest."],
        ],
      },
      {
        name: "Meetings and queries",
        about: "Count how many ranges are active at a time.",
        problems: [
          ["meeting-rooms", "Sorted by start, any overlap is a clash."],
          ["meeting-rooms-ii", "A heap of end times for the rooms in use."],
          ["meeting-rooms-iii", "Two heaps: free rooms and busy rooms."],
          ["minimum-interval-to-include-each-query", "Sort queries; a heap holds usable intervals."],
        ],
      },
    ],
  },
  {
    id: "math-geometry",
    name: "Math & Geometry",
    source: "Math & Geometry",
    about: "Number tricks and matrix manipulation.",
    shapes: [
      {
        name: "Matrices and points",
        about: "Move around a grid without extra space.",
        problems: [
          ["transpose-matrix", "Swap each cell with its mirror across the diagonal."],
          ["rotate-image", "Transpose, then reverse each row."],
          ["spiral-matrix", "Shrink the four borders as you go."],
          ["set-matrix-zeroes", "Use the first row and column as markers."],
          ["detect-squares", "Count points by coordinates; check the other corners."],
        ],
      },
      {
        name: "Numbers and digits",
        about: "Work digit by digit, and watch for overflow.",
        problems: [
          ["happy-number", "A repeated number means a cycle."],
          ["plus-one", "Carry from the last digit."],
          ["roman-to-integer", "A smaller numeral before a bigger one is subtracted."],
          ["excel-sheet-column-title", "Base 26, but starting at 1."],
          ["multiply-strings", "Digit by digit, like long multiplication."],
          ["powx-n", "Square the base and halve the exponent."],
        ],
      },
      {
        name: "Greatest common divisor",
        about: "Euclid's algorithm finds it quickly.",
        problems: [
          ["greatest-common-divisor-of-strings", "The answer's length divides both lengths."],
          ["insert-greatest-common-divisors-in-linked-list", "Compute a gcd between each neighbouring pair."],
        ],
      },
    ],
  },
  {
    id: "bit-manipulation",
    name: "Bit Manipulation",
    source: "Bit Manipulation",
    about: "Work on the bits directly.",
    shapes: [
      {
        name: "Single bits and counting",
        about: "Look at one bit at a time, or count them.",
        problems: [
          ["single-number", "XOR cancels equal numbers."],
          ["number-of-1-bits", "Clear the lowest set bit until none are left."],
          ["counting-bits", "Reuse the answer for the number halved."],
          ["reverse-bits", "Shift out one bit, shift it in the other way."],
          ["missing-number", "XOR the indices with the values."],
        ],
      },
      {
        name: "Arithmetic with bits",
        about: "Do addition and ranges with shifts and masks.",
        problems: [
          ["add-binary", "Add column by column with a carry."],
          ["sum-of-two-integers", "XOR adds without carry; AND finds the carry."],
          ["reverse-integer", "Pop a digit, push a digit, check for overflow."],
          ["bitwise-and-of-numbers-range", "The answer is the common prefix of both ends."],
          ["minimum-array-end", "Fill the free bits with the binary digits of n minus 1."],
        ],
      },
    ],
  },
];
