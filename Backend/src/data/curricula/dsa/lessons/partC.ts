import type { Lesson } from "../../lesson.types.js";

// Lessons for graphs, advanced graphs, 1-D DP and 2-D DP.

export const LESSONS_C: Record<string, Lesson> = {
  graphs: {
    title: "Graphs",
    minutes: 10,
    intro:
      "A graph is things (nodes) and links between them (edges). Most graph problems come down to one move: visit a node, mark it, then visit its neighbours.",
    blocks: [
      { t: "h", text: "How it is built: count the islands in a row of land" },
      {
        t: "p",
        text: "1 is land and 0 is water. Walk the cells. When you meet land you have not seen, that is a new island: flood it, marking every land cell joined to it. Step through it.",
      },
      {
        t: "trace",
        label: "Row 1, 1, 0, 1, 1, 0, 1",
        values: [1, 1, 0, 1, 1, 0, 1],
        steps: [
          {
            pointers: { i: 0 },
            window: [0, 1],
            hit: [0, 1],
            text: "Land, not seen. Islands = 1. The flood marks cells 0 and 1.",
          },
          {
            pointers: { i: 1 },
            window: [0, 2],
            text: "Cell 1 is already marked, so skip it. Cell 2 is water, skip it too.",
          },
          {
            pointers: { i: 3 },
            window: [3, 4],
            hit: [3, 4],
            text: "New land. Islands = 2. The flood marks cells 3 and 4.",
          },
          {
            pointers: { i: 6 },
            window: [6, 6],
            hit: [6],
            text: "New land. Islands = 3. Every cell was looked at a fixed number of times.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def num_islands(grid):\n    rows, cols = len(grid), len(grid[0])\n    seen = set()\n\n    def flood(r, c):\n        if r < 0 or c < 0 or r >= rows or c >= cols:\n            return\n        if grid[r][c] == \"0\" or (r, c) in seen:\n            return\n        seen.add((r, c))          # mark before going on\n        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):\n            flood(r + dr, c + dc)\n\n    count = 0\n    for r in range(rows):\n        for c in range(cols):\n            if grid[r][c] == \"1\" and (r, c) not in seen:\n                count += 1\n                flood(r, c)\n    return count",
      },
      { t: "h", text: "Depth-first or breadth-first?" },
      {
        t: "p",
        text: "Depth-first goes as far as it can, then backs up. It is short to write and fine for 'is it connected?' or 'how big is it?'. Breadth-first uses a queue and visits nodes in rings by distance. Use it when you need the fewest steps, like Rotting Oranges or Word Ladder.",
      },
      {
        t: "code",
        lang: "python",
        text: "from collections import deque\n\ndef bfs(start, neighbours):\n    dist = {start: 0}\n    q = deque([start])\n    while q:\n        node = q.popleft()\n        for nxt in neighbours(node):\n            if nxt not in dist:          # first visit is the shortest\n                dist[nxt] = dist[node] + 1\n                q.append(nxt)\n    return dist",
      },
      { t: "h", text: "When to reach for it" },
      {
        t: "list",
        items: [
          "There is a grid and cells touch their neighbours.",
          "Things are linked: people, words, courses, accounts.",
          "You need the fewest moves from one state to another.",
          "Some tasks must happen before others.",
        ],
      },
      { t: "h", text: "Four shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Grid search",
            text: "Each cell is a node. Start from many cells at once when several sources spread together. Example: Rotting Oranges.",
          },
          {
            title: "Build the graph first",
            text: "Turn the input into an adjacency list, then search. Example: Clone Graph, Word Ladder.",
          },
          {
            title: "Topological sort",
            text: "Count incoming edges. Take nodes with zero, lower their neighbours' counts, repeat. If some nodes are never taken, there is a cycle. Example: Course Schedule.",
          },
          {
            title: "Union-find",
            text: "Each node points to a group leader. Joining two groups is one link. Example: Redundant Connection.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "from collections import deque\n\ndef can_finish(n, prereqs):\n    adj = [[] for _ in range(n)]\n    indeg = [0] * n\n    for course, pre in prereqs:\n        adj[pre].append(course)\n        indeg[course] += 1\n    q = deque(i for i in range(n) if indeg[i] == 0)\n    taken = 0\n    while q:\n        node = q.popleft()\n        taken += 1\n        for nxt in adj[node]:\n            indeg[nxt] -= 1\n            if indeg[nxt] == 0:\n                q.append(nxt)\n    return taken == n            # less than n means a cycle",
      },
      {
        t: "code",
        lang: "python",
        text: "parent = list(range(n))\n\ndef find(x):\n    while parent[x] != x:\n        parent[x] = parent[parent[x]]   # shorten the path\n        x = parent[x]\n    return x\n\ndef union(a, b):\n    ra, rb = find(a), find(b)\n    if ra == rb:\n        return False      # already joined: this edge makes a cycle\n    parent[ra] = rb\n    return True",
      },
      {
        t: "table",
        caption: "What it costs (V nodes, E edges)",
        head: ["Approach", "Time", "Extra space"],
        rows: [
          ["DFS or BFS", "O(V + E)", "O(V)"],
          ["Topological sort", "O(V + E)", "O(V)"],
          ["Union-find, E unions", "About O(E)", "O(V)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Marking a node as seen only when you pop it, so it enters the queue many times.",
          "Forgetting to check the grid edges before reading a cell.",
          "Deep recursion on a big grid: Python stops at about 1000 calls. Use a stack or a queue.",
          "Building edges the wrong way round in a prerequisite list.",
        ],
      },
    ],
    quiz: [
      {
        q: "You need the fewest moves from a start state to a target. Which search do you use?",
        options: ["Depth-first search", "Breadth-first search", "Union-find", "Sorting"],
        answer: 1,
        why: "Breadth-first visits nodes in order of distance, so the first time it reaches the target is the shortest way.",
      },
      {
        q: "In Rotting Oranges, where does the search start?",
        options: [
          "From the top-left cell",
          "From each fresh orange in turn",
          "From every rotten orange at once",
          "From the cell in the middle",
        ],
        answer: 2,
        why: "All rotten oranges spread at the same time, so put them all in the queue first. Each ring of the search is one minute.",
      },
      {
        q: "A topological sort takes 4 of 6 courses and then the queue is empty. What does it mean?",
        options: [
          "There is a cycle, so not every course can be taken",
          "Two courses have no prerequisites",
          "The remaining 2 courses have no prerequisites at all",
          "The answer is 4",
        ],
        answer: 0,
        why: "Nodes in a cycle wait on each other, so their incoming count never reaches zero and they are never taken.",
      },
      {
        q: "In union-find, find(a) equals find(b) before you add the edge a-b. What does the edge do?",
        options: [
          "It joins two groups",
          "It changes nothing and is never needed",
          "It splits a group",
          "It closes a cycle",
        ],
        answer: 3,
        why: "a and b are already connected, so one more edge between them makes a loop. That is the edge Redundant Connection asks for.",
      },
    ],
  },

  "advanced-graphs": {
    title: "Advanced Graphs",
    minutes: 10,
    intro:
      "When edges have costs, the path with the fewest edges is not always the cheapest. Dijkstra's algorithm finds cheapest paths, and Kruskal's or Prim's connects every node at the lowest total cost.",
    blocks: [
      { t: "h", text: "How it is built: Dijkstra from node A" },
      {
        t: "p",
        text: "Keep a heap of (cost so far, node). Always pop the cheapest. The first time a node is popped, its cost is final, because every other route costs at least as much. Edges: A-B 4, A-C 1, C-B 2, B-D 1, C-D 5, D-E 3. The cells show each node's final cost.",
      },
      {
        t: "trace",
        label: "Nodes A, B, C, D, E with final costs 0, 3, 1, 4, 7",
        values: ["A 0", "B 3", "C 1", "D 4", "E 7"],
        steps: [
          {
            pointers: { pop: 0 },
            hit: [0],
            text: "Pop A at 0. Push B at 4 and C at 1.",
          },
          {
            pointers: { pop: 2 },
            hit: [0, 2],
            text: "Pop C at 1. Push B at 1 + 2 = 3 and D at 1 + 5 = 6.",
          },
          {
            pointers: { pop: 1 },
            hit: [0, 1, 2],
            text: "Pop B at 3. The old entry B at 4 is now stale. Push D at 3 + 1 = 4.",
          },
          {
            pointers: { pop: 3 },
            hit: [0, 1, 2, 3],
            text: "Pop D at 4. Push E at 7. The old entries, B at 4 and D at 6, are skipped when they pop, because those nodes are already done.",
          },
          {
            pointers: { pop: 4 },
            hit: [0, 1, 2, 3, 4],
            text: "Pop E at 7. Every node is final.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "import heapq\n\ndef dijkstra(adj, src):\n    # adj[u] is a list of (v, weight)\n    dist = {}\n    heap = [(0, src)]\n    while heap:\n        d, u = heapq.heappop(heap)\n        if u in dist:\n            continue              # a stale, dearer entry\n        dist[u] = d\n        for v, w in adj[u]:\n            if v not in dist:\n                heapq.heappush(heap, (d + w, v))\n    return dist",
      },
      { t: "h", text: "Why it works" },
      {
        t: "p",
        text: "Costs are never negative, so a path can only get dearer as it grows. When the cheapest entry in the heap is node u, no other route can reach u for less. With negative edges this breaks, and you need Bellman-Ford.",
      },
      { t: "h", text: "Change what 'cost' means" },
      {
        t: "p",
        text: "Dijkstra works for any cost that never goes down along a path. In Path With Minimum Effort the cost of a path is its biggest step, so use max(d, step) instead of d + w. Swim in Rising Water does the same with the highest cell.",
      },
      { t: "h", text: "A limit on the number of edges" },
      {
        t: "p",
        text: "Cheapest Flights Within K Stops caps the edges a path may use. Bellman-Ford fits: run k + 1 rounds, and in each round relax every edge using a copy of the last round's costs, so one round adds at most one edge.",
      },
      {
        t: "code",
        lang: "python",
        text: "def cheapest(n, flights, src, dst, k):\n    cost = [float(\"inf\")] * n\n    cost[src] = 0\n    for _ in range(k + 1):\n        nxt = cost[:]                 # read last round, write this one\n        for u, v, w in flights:\n            if cost[u] + w < nxt[v]:\n                nxt[v] = cost[u] + w\n        cost = nxt\n    return -1 if cost[dst] == float(\"inf\") else cost[dst]",
      },
      { t: "h", text: "Minimum spanning tree" },
      {
        t: "cards",
        items: [
          {
            title: "Kruskal's",
            text: "Sort all edges by cost. Take each one unless union-find says its ends are already joined. Stop at n - 1 edges.",
          },
          {
            title: "Prim's",
            text: "Grow one tree. A heap holds edges leaving the tree; always add the cheapest one that reaches a new node.",
          },
          {
            title: "Critical edges",
            text: "Build the tree without an edge: if the cost rises, the edge is critical. Force it in first: if the cost stays the same, it can be in some best tree.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def kruskal(n, edges):\n    parent = list(range(n))\n    def find(x):\n        while parent[x] != x:\n            parent[x] = parent[parent[x]]\n            x = parent[x]\n        return x\n    total = used = 0\n    for w, u, v in sorted(edges):\n        ru, rv = find(u), find(v)\n        if ru != rv:\n            parent[ru] = rv\n            total += w\n            used += 1\n            if used == n - 1:\n                break\n    return total",
      },
      { t: "h", text: "Harder ordering and merging" },
      {
        t: "list",
        items: [
          "Alien Dictionary: compare each pair of neighbouring words; the first different letter gives one edge. Then topological sort.",
          "Reconstruct Itinerary: use every edge once. Visit destinations in sorted order and add a stop to the answer only when it has no edges left, then reverse.",
          "Greatest Common Divisor Traversal: union each number with its prime factors, then check there is one group.",
        ],
      },
      {
        t: "table",
        caption: "What it costs (V nodes, E edges)",
        head: ["Algorithm", "Time", "Use it for"],
        rows: [
          ["Dijkstra with a heap", "O(E log V)", "Cheapest path, no negative edges"],
          ["Bellman-Ford", "O(V \u00b7 E)", "Negative edges, or a cap on edges"],
          ["Kruskal's", "O(E log E)", "Spanning tree from an edge list"],
          ["Prim's with a heap", "O(E log V)", "Spanning tree on a dense graph"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Not skipping stale heap entries, so a node is handled twice.",
          "Using Dijkstra with negative edges.",
          "In Bellman-Ford with a stop limit, updating the same array you read from, so one round uses many edges.",
          "In Alien Dictionary, missing the case where a longer word comes before its own prefix: that order is invalid.",
        ],
      },
    ],
    quiz: [
      {
        q: "Why is a node's cost final the first time Dijkstra pops it?",
        options: [
          "The heap is sorted by node name",
          "Edges cannot be negative, so any other route costs at least as much",
          "Every node has the same number of edges",
          "Dijkstra only runs on graphs with no cycles, so there is just one route to each node",
        ],
        answer: 1,
        why: "It was the cheapest entry, and adding more non-negative edges never makes a path cheaper.",
      },
      {
        q: "Cheapest flight with at most k stops. Why copy the cost array in each Bellman-Ford round?",
        options: [
          "So a round can reuse the newest costs and chain several flights",
          "So the answer is sorted",
          "So each round adds at most one edge to any path",
          "Because Python lists cannot change",
        ],
        answer: 2,
        why: "Reading from last round's costs means a path can grow by only one flight per round, which keeps the stop count honest.",
      },
      {
        q: "In Kruskal's, when do you skip an edge?",
        options: [
          "When its two ends are already in the same group",
          "When it is the most expensive edge so far",
          "When both of its ends have not been touched by any edge yet",
          "Never: Kruskal's takes every edge",
        ],
        answer: 0,
        why: "Joining two nodes that are already connected would make a cycle and add cost for nothing.",
      },
      {
        q: "Path With Minimum Effort: the cost of a path is its largest step. How do you adapt Dijkstra?",
        options: [
          "Use a plain queue instead of a heap",
          "Sum the steps as usual",
          "Use breadth-first search with no costs",
          "The new cost is max(current cost, step)",
        ],
        answer: 3,
        why: "The largest step never goes down as a path grows, so Dijkstra still works with max in place of plus.",
      },
    ],
  },

  "dp-1d": {
    title: "1-D Dynamic Programming",
    minutes: 10,
    intro:
      "Dynamic programming answers a big question from the answers to smaller ones, and stores each answer so it is worked out once. In 1-D DP the small questions sit along a line: 'the best up to index i'.",
    blocks: [
      { t: "h", text: "How it is built: House Robber" },
      {
        t: "p",
        text: "You cannot rob two houses side by side. At each house, either skip it and keep the best so far, or rob it and add it to the best from two houses back. Below, best[i] means the most you can take from houses 0 to i.",
      },
      {
        t: "trace",
        label: "Houses 2, 7, 9, 3, 1",
        values: [2, 7, 9, 3, 1],
        steps: [
          {
            pointers: { i: 0 },
            window: [0, 0],
            text: "best[0] = 2. Only one house to take.",
          },
          {
            pointers: { i: 1 },
            window: [0, 1],
            text: "best[1] = max(2, 7) = 7. Take the richer of the first two.",
          },
          {
            pointers: { i: 2 },
            window: [0, 2],
            text: "Skip: 7. Rob: 9 + best[0] = 11. best[2] = 11.",
          },
          {
            pointers: { i: 3 },
            window: [0, 3],
            text: "Skip: 11. Rob: 3 + best[1] = 10. best[3] = 11.",
          },
          {
            pointers: { i: 4 },
            window: [0, 4],
            hit: [0, 2, 4],
            text: "Skip: 11. Rob: 1 + best[2] = 12. best[4] = 12, from houses 0, 2 and 4.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def rob(nums):\n    prev2, prev1 = 0, 0          # best two back, best one back\n    for n in nums:\n        prev2, prev1 = prev1, max(prev1, prev2 + n)\n    return prev1",
      },
      { t: "h", text: "How to find the recurrence" },
      {
        t: "list",
        items: [
          "Say in words what dp[i] means. Be exact: 'up to i' or 'ending at i'.",
          "Ask what choice you make at i, and which smaller answers each choice needs.",
          "Write the base cases: the smallest i you can answer directly.",
          "Fill the table in an order where every value you read is already done.",
          "If dp[i] reads only the last few values, keep just those.",
        ],
      },
      { t: "h", text: "Three shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Steps along a line",
            text: "dp[i] uses dp[i-1] and dp[i-2]. Example: Climbing Stairs, Decode Ways.",
          },
          {
            title: "Choose or skip (knapsack)",
            text: "dp[amount] is built from dp[amount - item]. Example: Coin Change, Partition Equal Subset Sum.",
          },
          {
            title: "Ending at i",
            text: "dp[i] is the best answer that ends exactly at i; the final answer is the best over all i. Example: Longest Increasing Subsequence.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def coin_change(coins, amount):\n    INF = amount + 1\n    dp = [0] + [INF] * amount     # dp[a] = fewest coins for a\n    for a in range(1, amount + 1):\n        for c in coins:\n            if c <= a:\n                dp[a] = min(dp[a], dp[a - c] + 1)\n    return -1 if dp[amount] == INF else dp[amount]",
      },
      {
        t: "p",
        text: "For Partition Equal Subset Sum, each number may be used once. Keep a list of reachable sums and loop the sums downward, so a number is not counted twice in one pass.",
      },
      {
        t: "code",
        lang: "python",
        text: "def can_partition(nums):\n    total = sum(nums)\n    if total % 2:\n        return False\n    half = total // 2\n    can = [True] + [False] * half\n    for n in nums:\n        for s in range(half, n - 1, -1):   # downward: use n once\n            can[s] = can[s] or can[s - n]\n    return can[half]",
      },
      { t: "h", text: "Two tricks worth knowing" },
      {
        t: "list",
        items: [
          "Maximum Product Subarray: keep the largest and the smallest product ending here. A negative number swaps them.",
          "Palindromes: expand from each centre, one letter and between two letters. That is O(n\u00b2) time and O(1) space.",
          "House Robber II: the houses form a circle, so run the line version without the first house, then without the last.",
        ],
      },
      {
        t: "table",
        caption: "What it costs",
        head: ["Problem", "Time", "Extra space"],
        rows: [
          ["Climbing Stairs, House Robber", "O(n)", "O(1)"],
          ["Coin Change (n amounts, k coins)", "O(n \u00b7 k)", "O(n)"],
          ["Longest Increasing Subsequence, simple", "O(n\u00b2)", "O(n)"],
          ["Plain recursion without storing answers", "Often O(2\u207f)", "O(n)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Mixing up 'best up to i' and 'best ending at i'.",
          "Wrong base cases, such as dp[0] for an empty amount.",
          "Looping sums upward when each item may be used only once.",
          "In Decode Ways, forgetting that '0' cannot be decoded alone.",
        ],
      },
    ],
    quiz: [
      {
        q: "House Robber with houses 2, 7, 9. What is best[2]?",
        options: ["9", "11", "16", "18"],
        answer: 1,
        why: "Rob house 2 and add best[0]: 9 + 2 = 11. That beats skipping it, which gives 7.",
      },
      {
        q: "In Coin Change, dp[a] is the fewest coins for amount a. What is dp[0]?",
        options: ["0", "1", "Infinity", "The smallest coin"],
        answer: 0,
        why: "Making 0 needs no coins. Every other amount builds on it with dp[a - c] + 1.",
      },
      {
        q: "Each number may be used once, with a 1-D table of reachable sums. Which way do you loop the sums?",
        options: [
          "Upward, from small to large",
          "In any order",
          "Downward, from large to small",
          "Only over even sums",
        ],
        answer: 2,
        why: "Going down, can[s - n] still holds the value from before this number, so n is not used twice.",
      },
      {
        q: "Why does Maximum Product Subarray track the smallest product as well as the largest?",
        options: [
          "Because the smallest product is what resets the running answer after a zero",
          "To make it run faster",
          "Because the answer is always negative",
          "A negative number turns the smallest product into the largest",
        ],
        answer: 3,
        why: "A big negative product times a negative number becomes a big positive one, so you must keep it.",
      },
    ],
  },

  "dp-2d": {
    title: "2-D Dynamic Programming",
    minutes: 11,
    intro:
      "Some answers depend on two things at once: a row and a column, the first i letters of one word and the first j of another, or an item and an amount. Then the table has two dimensions.",
    blocks: [
      { t: "h", text: "How it is built: a grid of paths" },
      {
        t: "p",
        text: "In Unique Paths you move only right or down. The paths into a cell are the paths into the cell above plus the paths into the cell to the left. Fill row by row.",
      },
      {
        t: "table",
        caption: "Paths to each cell of a 3 by 4 grid",
        head: ["Row", "col 0", "col 1", "col 2", "col 3"],
        rows: [
          ["row 0", "1", "1", "1", "1"],
          ["row 1", "1", "2", "3", "4"],
          ["row 2", "1", "3", "6", "10"],
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def unique_paths(m, n):\n    row = [1] * n                 # the top row\n    for _ in range(1, m):\n        for c in range(1, n):\n            row[c] += row[c - 1]  # above (old value) + left (new value)\n    return row[-1]",
      },
      {
        t: "p",
        text: "Only one row is kept. Before the update, row[c] still holds the cell above, and row[c - 1] already holds the cell to the left.",
      },
      { t: "h", text: "Knapsack in a row: Coin Change II" },
      {
        t: "p",
        text: "Count the ways to make each amount, with coins 1 and 2. Loop over coins first, then amounts, so each mix of coins is counted once, not once per order. After coin 1, every amount from 0 to 4 has 1 way. Now add coin 2. Each cell is an amount.",
      },
      {
        t: "trace",
        label: "Amounts 0 to 4, ways using coin 1, then adding coin 2",
        values: [0, 1, 2, 3, 4],
        steps: [
          {
            pointers: { a: 2, from: 0 },
            window: [0, 2],
            text: "ways[2] = 1 + ways[0] = 2: 1+1, or 2.",
          },
          {
            pointers: { a: 3, from: 1 },
            window: [0, 3],
            text: "ways[3] = 1 + ways[1] = 2: 1+1+1, or 1+2.",
          },
          {
            pointers: { a: 4, from: 2 },
            window: [0, 4],
            hit: [4],
            text: "ways[4] = 1 + ways[2] = 3, using the updated ways[2]: 1+1+1+1, 1+1+2, 2+2.",
          },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "def change(amount, coins):\n    ways = [1] + [0] * amount\n    for c in coins:                       # coins outside: combinations\n        for a in range(c, amount + 1):    # upward: a coin may repeat\n            ways[a] += ways[a - c]\n    return ways[amount]",
      },
      { t: "h", text: "Two strings" },
      {
        t: "p",
        text: "dp[i][j] answers the question for the first i letters of one string and the first j of the other. Row 0 and column 0 stand for an empty string. Look at the last letters: if they match, step back on both; if not, try each way of dropping one.",
      },
      {
        t: "code",
        lang: "python",
        text: "def lcs(a, b):\n    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]\n    for i in range(1, len(a) + 1):\n        for j in range(1, len(b) + 1):\n            if a[i - 1] == b[j - 1]:\n                dp[i][j] = dp[i - 1][j - 1] + 1    # extend the diagonal\n            else:\n                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])\n    return dp[-1][-1]",
      },
      {
        t: "table",
        caption: "Longest common subsequence of 'ace' and 'abcde'",
        head: ["Text 1 / Text 2", "\u2205", "a", "b", "c", "d", "e"],
        rows: [
          ["\u2205", "0", "0", "0", "0", "0", "0"],
          ["a", "0", "1", "1", "1", "1", "1"],
          ["c", "0", "1", "1", "2", "2", "2"],
          ["e", "0", "1", "1", "2", "2", "3"],
        ],
      },
      { t: "h", text: "Shapes you will see" },
      {
        t: "cards",
        items: [
          {
            title: "Grids",
            text: "From above and from the left. An obstacle has 0 paths. Example: Minimum Path Sum.",
          },
          {
            title: "Two strings",
            text: "Match, or drop a letter from one side. Edit Distance adds 1 for insert, delete or replace and takes the cheapest.",
          },
          {
            title: "Items and a target",
            text: "Each item, each amount. Target Sum turns plus and minus into a subset that reaches (total + target) / 2.",
          },
          {
            title: "States and ranges",
            text: "Add a state, like holding a stock or resting, or use dp[l][r] over a range. Example: Burst Balloons picks the last balloon in each range.",
          },
        ],
      },
      {
        t: "table",
        caption: "What it costs",
        head: ["Problem", "Time", "Extra space"],
        rows: [
          ["Grid of m by n", "O(m \u00b7 n)", "O(n) with one row"],
          ["Two strings of lengths m and n", "O(m \u00b7 n)", "O(m \u00b7 n), or O(n) with two rows"],
          ["Ranges, like Burst Balloons", "O(n\u00b3)", "O(n\u00b2)"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Off by one: dp[i][j] covers a[:i], so the letter is a[i - 1].",
          "Forgetting the empty row and column, which hold the base cases.",
          "Swapping the loops in Coin Change II, which counts orders instead of combinations.",
          "Keeping one row but overwriting a value you still need from the row above.",
        ],
      },
    ],
    quiz: [
      {
        q: "In Unique Paths, how many paths reach a cell?",
        options: [
          "The cell above times the cell to the left",
          "The cell above plus the cell to the left",
          "The larger of the two",
          "Always 1",
        ],
        answer: 1,
        why: "Every path into the cell comes last from above or last from the left, and those two groups do not overlap.",
      },
      {
        q: "Longest common subsequence: a[i - 1] equals b[j - 1]. What is dp[i][j]?",
        options: [
          "dp[i - 1][j - 1] + 1",
          "max(dp[i - 1][j], dp[i][j - 1])",
          "dp[i - 1][j] + 1",
          "0",
        ],
        answer: 0,
        why: "The matching letter extends the best answer for both shorter prefixes, which sits on the diagonal.",
      },
      {
        q: "Coin Change II counts combinations. Which loop goes outside?",
        options: [
          "Amounts outside, coins inside",
          "It does not matter",
          "Coins outside, amounts inside",
          "Run both orders and take the smaller",
        ],
        answer: 2,
        why: "With coins outside, each coin is added in a fixed order, so 1+2 and 2+1 count as one way.",
      },
      {
        q: "In Edit Distance, row 0 means the first word is empty. What is dp[0][j]?",
        options: ["0", "1", "The length of the first word", "j"],
        answer: 3,
        why: "Turning an empty word into j letters takes j inserts.",
      },
    ],
  },
};
