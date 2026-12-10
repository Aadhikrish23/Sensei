import type { Lesson } from "../lesson.types.js";

// One lesson per SQL group, written for Sensei. Examples use a small shop
// schema: customers, orders, employees and departments. Standard SQL; where
// databases differ the lesson says so.

export const LESSONS: Record<string, Lesson> = {
  "sql-select": {
    title: "SELECT and filtering",
    minutes: 8,
    intro:
      "Every query starts the same way: say which columns you want, from which table, and which rows count. Get WHERE right and most of SQL follows.",
    blocks: [
      { t: "h", text: "The shape of a query" },
      {
        t: "p",
        text: "SELECT lists the columns, FROM names the table, and WHERE keeps only the rows whose condition is true. You describe the result; the database decides how to find it.",
      },
      {
        t: "code",
        lang: "sql",
        text: "SELECT name, city\nFROM customers\nWHERE city = 'Pune'\n  AND signup_year >= 2024;",
      },
      { t: "h", text: "Building conditions" },
      {
        t: "table",
        caption: "Common operators in WHERE",
        head: ["Operator", "Means", "Example"],
        rows: [
          ["=, <>, <, >", "Compare values", "price > 100"],
          ["AND, OR, NOT", "Combine conditions", "a = 1 OR b = 2"],
          ["IN (...)", "Any value in a list", "city IN ('Pune', 'Delhi')"],
          ["BETWEEN x AND y", "Inclusive range", "age BETWEEN 18 AND 30"],
          ["LIKE", "Text pattern: % any run, _ one character", "name LIKE 'A%'"],
        ],
      },
      {
        t: "p",
        text: "AND binds tighter than OR, just as multiplication binds tighter than addition. 'a OR b AND c' means 'a OR (b AND c)'. Use brackets whenever you mix them, so the reader does not have to remember.",
      },
      { t: "h", text: "Habits that save you" },
      {
        t: "list",
        items: [
          "Name the columns you need instead of SELECT *: the result stays stable when the table grows.",
          "Give computed columns a name with AS, for example price * qty AS total.",
          "Text uses single quotes. Double quotes are for names of columns or tables.",
          "A column alias from SELECT cannot be used in WHERE of the same query, because WHERE runs first.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does WHERE status = 'paid' OR status = 'sent' AND total > 100 return?",
        options: [
          "Rows that are paid or sent, all with total over 100",
          "All paid rows, plus sent rows with total over 100",
          "Only rows with total over 100",
          "An error, because brackets are required",
        ],
        answer: 1,
        why: "AND binds first, so the condition reads status = 'paid' OR (status = 'sent' AND total > 100).",
      },
      {
        q: "Which pattern matches names that start with 'Ra'?",
        options: ["LIKE '%Ra'", "LIKE 'Ra_'", "LIKE 'Ra%'", "LIKE '_Ra%'"],
        answer: 2,
        why: "% stands for any run of characters, so 'Ra%' is 'Ra' followed by anything.",
      },
      {
        q: "Is BETWEEN 10 AND 20 inclusive?",
        options: ["Yes, both ends", "Only the lower end", "Only the upper end", "Neither end"],
        answer: 0,
        why: "BETWEEN a AND b means >= a AND <= b.",
      },
      {
        q: "Why does SELECT price * qty AS total FROM t WHERE total > 50 fail in most databases?",
        options: [
          "AS cannot be used with arithmetic",
          "WHERE is evaluated before SELECT, so the alias does not exist yet",
          "total is a reserved word",
          "WHERE can only compare stored columns with constants, never with computed values",
        ],
        answer: 1,
        why: "Logically FROM and WHERE run before SELECT. Repeat the expression in WHERE, or wrap the query.",
      },
    ],
  },

  "sql-sorting": {
    title: "Sorting and limits",
    minutes: 7,
    intro:
      "A table has no built-in order. If the order of rows matters to you, you must ask for it with ORDER BY, every time.",
    blocks: [
      { t: "h", text: "ORDER BY" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT name, salary\nFROM employees\nORDER BY salary DESC, name ASC;  -- ties on salary are broken by name",
      },
      {
        t: "p",
        text: "Each sort key has its own direction; ASC is the default. Later keys only matter where earlier keys tie. Where NULLs go differs by database: PostgreSQL puts them last in ascending order, MySQL first. Say NULLS FIRST or NULLS LAST where it is supported.",
      },
      { t: "h", text: "DISTINCT" },
      {
        t: "p",
        text: "SELECT DISTINCT removes duplicate result rows, comparing every selected column together. DISTINCT city, country keeps one row per pair, not per city.",
      },
      { t: "h", text: "Taking the top rows" },
      {
        t: "code",
        lang: "sql",
        text: "-- The second highest distinct salary, or no row at all\nSELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;",
      },
      {
        t: "cards",
        items: [
          { title: "LIMIT n", text: "Keep the first n rows. Without ORDER BY, which rows you get is not defined." },
          { title: "OFFSET k", text: "Skip k rows first. Large offsets are slow, because the skipped rows are still read." },
          { title: "FETCH FIRST n ROWS ONLY", text: "The standard spelling of LIMIT. PostgreSQL and Oracle accept it as written; SQL Server needs ORDER BY and OFFSET 0 ROWS before it." },
        ],
      },
      {
        t: "p",
        text: "If a problem wants NULL when no row exists, wrap the query as a scalar subquery: SELECT (SELECT ... LIMIT 1 OFFSET 1) AS second. A scalar subquery with no row gives NULL.",
      },
    ],
    quiz: [
      {
        q: "What order do rows come back in when a query has no ORDER BY?",
        options: ["Insertion order", "Primary key order", "Not defined; it may change", "Alphabetical"],
        answer: 2,
        why: "Without ORDER BY the database may return rows in any order, and it can change between runs.",
      },
      {
        q: "ORDER BY dept, salary DESC sorts how?",
        options: [
          "Both columns descending",
          "dept ascending, then salary descending within each dept",
          "salary descending, then dept",
          "dept descending, then salary ascending within each separate dept",
        ],
        answer: 1,
        why: "Each key has its own direction, and the default is ascending.",
      },
      {
        q: "Why is DISTINCT needed when finding the second highest salary?",
        options: [
          "LIMIT needs DISTINCT",
          "Without it, two people sharing the top salary make OFFSET 1 return the top salary again",
          "OFFSET is ignored by the database unless the query also says DISTINCT, so the first row comes back",
          "It removes NULLs",
        ],
        answer: 1,
        why: "Duplicates of the top value would fill the first places; DISTINCT collapses them.",
      },
      {
        q: "SELECT DISTINCT city, country returns one row per...",
        options: ["city", "country", "different (city, country) pair", "table row"],
        answer: 2,
        why: "DISTINCT compares all the selected columns together.",
      },
    ],
  },

  "sql-nulls-case": {
    title: "NULLs and CASE",
    minutes: 8,
    intro:
      "NULL means 'unknown', not zero and not empty text. Comparing anything with an unknown gives unknown, and that one rule explains most NULL surprises.",
    blocks: [
      { t: "h", text: "Three-valued logic" },
      {
        t: "table",
        caption: "What comparisons with NULL give",
        head: ["Expression", "Result"],
        rows: [
          ["NULL = NULL", "UNKNOWN"],
          ["5 <> NULL", "UNKNOWN"],
          ["NULL IS NULL", "TRUE"],
          ["TRUE OR UNKNOWN", "TRUE"],
          ["FALSE AND UNKNOWN", "FALSE"],
          ["NOT UNKNOWN", "UNKNOWN"],
        ],
      },
      {
        t: "p",
        text: "WHERE keeps only rows where the condition is TRUE. So WHERE referee_id <> 2 silently drops rows where referee_id is NULL. To keep them, say so: WHERE referee_id <> 2 OR referee_id IS NULL.",
      },
      { t: "h", text: "Tools for NULL" },
      {
        t: "list",
        items: [
          "IS NULL and IS NOT NULL test for NULL; = NULL never does.",
          "COALESCE(a, b, c) returns the first value that is not NULL: COALESCE(bonus, 0).",
          "NULLIF(a, b) returns NULL when a equals b, handy to avoid dividing by zero: x / NULLIF(y, 0).",
          "COUNT(col) skips NULLs; COUNT(*) counts rows. SUM and AVG ignore NULLs too.",
        ],
      },
      { t: "h", text: "CASE: if-then inside a query" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT id,\n       CASE\n         WHEN parent_id IS NULL THEN 'Root'\n         WHEN id IN (SELECT parent_id FROM tree WHERE parent_id IS NOT NULL) THEN 'Inner'\n         ELSE 'Leaf'\n       END AS kind\nFROM tree;",
      },
      {
        t: "p",
        text: "WHEN branches are tried top to bottom and the first true one wins. With no ELSE, an unmatched row gets NULL. CASE works anywhere a value does: in SELECT, ORDER BY, inside SUM for conditional counts, and in UPDATE.",
      },
      {
        t: "p",
        text: "Note the IS NOT NULL in that subquery. It does not matter for IN, but NOT IN against a list that holds a NULL returns no rows at all, a trap the subqueries lesson covers again.",
      },
    ],
    quiz: [
      {
        q: "A table has 10 rows; 3 have email NULL. What does COUNT(email) return?",
        options: ["10", "7", "3", "NULL"],
        answer: 1,
        why: "COUNT(column) counts only values that are not NULL.",
      },
      {
        q: "Which condition finds rows with a missing phone?",
        options: ["phone = NULL", "phone IS NULL", "phone = ''", "NOT phone"],
        answer: 1,
        why: "= NULL is UNKNOWN for every row, so it matches nothing.",
      },
      {
        q: "What does COALESCE(NULL, NULL, 'x', 'y') return?",
        options: ["NULL", "'x'", "'y'", "An error"],
        answer: 1,
        why: "COALESCE returns its first argument that is not NULL.",
      },
      {
        q: "A CASE with no ELSE meets a row that matches no WHEN. What is the result?",
        options: ["An error", "An empty string", "NULL", "The first THEN value"],
        answer: 2,
        why: "A missing ELSE behaves like ELSE NULL.",
      },
    ],
  },

  "sql-aggregates": {
    title: "Aggregates, GROUP BY and HAVING",
    minutes: 9,
    intro:
      "Aggregates squash many rows into one number. GROUP BY decides which rows get squashed together, and HAVING filters the squashed results.",
    blocks: [
      { t: "h", text: "One row per group" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT customer_id,\n       COUNT(*)    AS orders,\n       SUM(total)  AS spent\nFROM orders\nWHERE status = 'paid'\nGROUP BY customer_id\nHAVING COUNT(*) >= 3\nORDER BY spent DESC;",
      },
      { t: "h", text: "The order a query runs in" },
      {
        t: "table",
        caption: "Logical order of the clauses",
        head: ["Step", "Clause", "Works on"],
        rows: [
          ["1", "FROM / JOIN", "Builds the rows"],
          ["2", "WHERE", "Single rows, before grouping"],
          ["3", "GROUP BY", "Forms groups"],
          ["4", "HAVING", "Whole groups, can use aggregates"],
          ["5", "SELECT", "Computes the output columns"],
          ["6", "ORDER BY, LIMIT", "Sorts and trims the result"],
        ],
      },
      {
        t: "p",
        text: "This order explains the rules. WHERE cannot use COUNT(*) because groups do not exist yet. Every column in SELECT must either be in GROUP BY or sit inside an aggregate, because a group has one value only for those.",
      },
      { t: "h", text: "Conditional aggregates" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT TO_CHAR(created_at, 'YYYY-MM') AS month,\n       COUNT(*) AS all_orders,\n       SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_orders,\n       AVG(CASE WHEN status = 'paid' THEN 1.0 ELSE 0 END) AS paid_share\nFROM orders\nGROUP BY TO_CHAR(created_at, 'YYYY-MM');",
      },
      {
        t: "list",
        items: [
          "COUNT(DISTINCT col) counts different values.",
          "Dividing two integers truncates in some databases; multiply by 1.0 first when you want a fraction.",
          "An aggregate over zero rows gives NULL, except COUNT, which gives 0.",
        ],
      },
    ],
    quiz: [
      {
        q: "Where do you filter on COUNT(*) > 5?",
        options: ["WHERE", "HAVING", "ORDER BY", "GROUP BY"],
        answer: 1,
        why: "HAVING runs after grouping, so it can see aggregates.",
      },
      {
        q: "SELECT dept, name, COUNT(*) FROM emp GROUP BY dept fails in standard SQL. Why?",
        options: [
          "COUNT needs a column",
          "name is neither grouped nor aggregated, so a group has no single name",
          "COUNT(*) cannot be combined with any plain column, even one that appears in the GROUP BY",
          "dept must come last",
        ],
        answer: 1,
        why: "Each output column needs one value per group.",
      },
      {
        q: "SUM(CASE WHEN x THEN 1 ELSE 0 END) computes...",
        options: [
          "The number of rows where x is true",
          "The sum of x",
          "The share of rows where x is true",
          "Whether any row has x",
        ],
        answer: 0,
        why: "Each matching row adds 1, others add 0.",
      },
      {
        q: "What does SELECT SUM(total) FROM orders WHERE false return?",
        options: ["0", "NULL", "An error", "No row at all"],
        answer: 1,
        why: "Aggregates other than COUNT return NULL over zero rows; wrap with COALESCE when you want 0.",
      },
    ],
  },

  "sql-joins": {
    title: "Joins",
    minutes: 9,
    intro:
      "Data lives in several tables so nothing is stored twice. Joins put it back together for a query, row by matching row.",
    blocks: [
      { t: "h", text: "INNER and LEFT" },
      {
        t: "code",
        lang: "sql",
        text: "-- Only customers who have orders\nSELECT c.name, o.id\nFROM customers c\nJOIN orders o ON o.customer_id = c.id;\n\n-- Every customer; order columns are NULL when there is none\nSELECT c.name, o.id\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;",
      },
      {
        t: "cards",
        items: [
          { title: "INNER JOIN", text: "Keeps pairs of rows that match. Rows with no partner vanish from both sides." },
          { title: "LEFT JOIN", text: "Keeps every row of the left table; missing right-side columns become NULL." },
          { title: "FULL JOIN", text: "Keeps unmatched rows from both sides. MySQL has no FULL JOIN." },
          { title: "CROSS JOIN", text: "Every row with every row. Rarely wanted, often an accident." },
        ],
      },
      { t: "h", text: "Finding rows with no match" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;",
      },
      {
        t: "p",
        text: "This anti-join keeps customers whose LEFT JOIN found nothing. Be careful where a condition goes: a filter on the right table in WHERE (WHERE o.status = 'paid') throws away the NULL rows and quietly turns a LEFT JOIN into an inner one. Put it in ON to keep unmatched customers.",
      },
      { t: "h", text: "Self joins" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT e.name\nFROM employees e\nJOIN employees m ON m.id = e.manager_id\nWHERE e.salary > m.salary;",
      },
      {
        t: "p",
        text: "One table, two aliases, two roles. Self joins also compare a row with yesterday's row or the next row, though window functions often do that more simply.",
      },
      {
        t: "p",
        text: "Watch the row count: joining one customer to five orders gives five rows. Summing a customer column after such a join counts it five times.",
      },
    ],
    quiz: [
      {
        q: "customers has 4 rows; 3 of them have orders. How many distinct customers does a LEFT JOIN from customers to orders show?",
        options: ["3", "4", "Depends on the order count", "0"],
        answer: 1,
        why: "LEFT JOIN keeps every row of the left table.",
      },
      {
        q: "A LEFT JOIN followed by WHERE o.status = 'paid' behaves like...",
        options: ["A FULL JOIN", "An INNER JOIN", "A CROSS JOIN", "The same LEFT JOIN"],
        answer: 1,
        why: "Unmatched rows have o.status NULL, and the WHERE drops them.",
      },
      {
        q: "How do you list customers with no orders?",
        options: [
          "INNER JOIN orders, WHERE o.id IS NULL",
          "LEFT JOIN orders, WHERE o.id IS NULL",
          "CROSS JOIN orders",
          "LEFT JOIN orders, WHERE o.id IS NOT NULL",
        ],
        answer: 1,
        why: "Only customers whose join found nothing have NULL order ids.",
      },
      {
        q: "What do you need to join a table to itself?",
        options: ["The special SELF JOIN keyword in place of JOIN", "Two different aliases for the table", "A view", "It is not allowed"],
        answer: 1,
        why: "Aliases let the query tell the two roles apart.",
      },
    ],
  },

  "sql-subqueries": {
    title: "Subqueries",
    minutes: 9,
    intro:
      "A subquery is a query used as a value, a list or a table inside another query. It lets you ask a question whose answer depends on another answer.",
    blocks: [
      { t: "h", text: "Three places a subquery fits" },
      {
        t: "cards",
        items: [
          { title: "Scalar", text: "Returns one value: WHERE salary > (SELECT AVG(salary) FROM employees)." },
          { title: "List", text: "Used with IN, EXISTS, ANY or ALL: WHERE id IN (SELECT customer_id FROM orders)." },
          { title: "Derived table", text: "Used in FROM like a table; it needs an alias." },
        ],
      },
      { t: "h", text: "Correlated subqueries" },
      {
        t: "code",
        lang: "sql",
        text: "-- Highest paid employee(s) in each department\nSELECT e.department_id, e.name, e.salary\nFROM employees e\nWHERE e.salary = (\n  SELECT MAX(x.salary)\n  FROM employees x\n  WHERE x.department_id = e.department_id\n);",
      },
      {
        t: "p",
        text: "The inner query refers to e from the outer one, so conceptually it runs once per outer row. Databases often rewrite this into a join. Joining to a grouped derived table, one row per department with its maximum, is an equal way to write it.",
      },
      { t: "h", text: "EXISTS versus IN, and the NOT IN trap" },
      {
        t: "p",
        text: "EXISTS asks only whether a row exists, and can stop at the first one. IN compares against a list. They agree for positive checks. For negative checks they do not: if the subquery's list contains a NULL, x NOT IN (list) is never TRUE, so the query returns nothing.",
      },
      {
        t: "code",
        lang: "sql",
        text: "-- Safe whatever the data\nSELECT c.name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o WHERE o.customer_id = c.id\n);",
      },
      {
        t: "list",
        items: [
          "A scalar subquery that returns two rows is an error at run time.",
          "A scalar subquery that returns no row gives NULL.",
          "Prefer NOT EXISTS over NOT IN when the column may hold NULL.",
        ],
      },
    ],
    quiz: [
      {
        q: "What makes a subquery correlated?",
        options: [
          "It uses an aggregate",
          "It refers to a column of the outer query",
          "It sits in FROM",
          "It returns more than one row to the outer query",
        ],
        answer: 1,
        why: "Its result depends on the current outer row.",
      },
      {
        q: "orders.customer_id contains a NULL. What does WHERE id NOT IN (SELECT customer_id FROM orders) return?",
        options: ["Customers without orders", "No rows", "All customers", "An error"],
        answer: 1,
        why: "id <> NULL is UNKNOWN, so NOT IN is never TRUE.",
      },
      {
        q: "A scalar subquery matches no rows. Its value is...",
        options: ["0", "An error", "NULL", "An empty list"],
        answer: 2,
        why: "An empty scalar subquery gives NULL.",
      },
      {
        q: "What does a subquery in FROM require in most databases?",
        options: ["An ORDER BY", "An alias", "A GROUP BY", "A LIMIT"],
        answer: 1,
        why: "A derived table needs a name so the outer query can refer to it.",
      },
    ],
  },

  "sql-ctes": {
    title: "Common table expressions",
    minutes: 8,
    intro:
      "WITH lets you name a step of a query and use it below, like a variable. Long queries become a list of small, readable steps.",
    blocks: [
      { t: "h", text: "Naming steps" },
      {
        t: "code",
        lang: "sql",
        text: "WITH first_login AS (\n  SELECT player_id, MIN(event_date) AS first_day\n  FROM activity\n  GROUP BY player_id\n),\nreturned AS (\n  SELECT f.player_id\n  FROM first_login f\n  JOIN activity a\n    ON a.player_id = f.player_id\n   AND a.event_date = f.first_day + 1\n)\nSELECT ROUND(COUNT(*) * 1.0 / (SELECT COUNT(*) FROM first_login), 2) AS fraction\nFROM returned;",
      },
      {
        t: "p",
        text: "Each CTE can read the ones above it, and the final SELECT reads like a sentence. Date arithmetic such as + 1 on a date varies by database; PostgreSQL accepts it, MySQL wants DATE_ADD.",
      },
      { t: "h", text: "CTE or subquery?" },
      {
        t: "list",
        items: [
          "A CTE can be used several times in the same query; a subquery must be repeated.",
          "Modern databases usually optimise both the same way. PostgreSQL before version 12 always computed CTEs separately.",
          "A CTE lives only for its one statement. For reuse across queries, use a view.",
        ],
      },
      { t: "h", text: "Recursive CTEs" },
      {
        t: "code",
        lang: "sql",
        text: "WITH RECURSIVE chain AS (\n  SELECT id, name, manager_id, 1 AS depth\n  FROM employees\n  WHERE manager_id IS NULL              -- start: the top\n  UNION ALL\n  SELECT e.id, e.name, e.manager_id, c.depth + 1\n  FROM employees e\n  JOIN chain c ON e.manager_id = c.id   -- step: one level down\n)\nSELECT * FROM chain ORDER BY depth;",
      },
      {
        t: "p",
        text: "A recursive CTE has a starting query, UNION ALL, and a step that reads the CTE itself. It repeats the step on the new rows until a step adds nothing. If the data has a loop, it never stops; add a depth limit when you are unsure.",
      },
    ],
    quiz: [
      {
        q: "Inside one WITH, can the second CTE read the first?",
        options: ["Yes", "No", "Only if RECURSIVE is used", "Only in MySQL"],
        answer: 0,
        why: "CTEs can read any CTE defined above them.",
      },
      {
        q: "What are the two parts of a recursive CTE, joined by UNION ALL?",
        options: [
          "A SELECT and a GROUP BY",
          "A starting query and a step that reads the CTE",
          "Two independent tables",
          "An INSERT that fills a table and a SELECT that reads it",
        ],
        answer: 1,
        why: "The starting query gives the first rows; the step builds new rows from the last ones.",
      },
      {
        q: "When does a recursive CTE stop?",
        options: [
          "After 100 steps, always",
          "When a step returns no new rows",
          "When it reaches a NULL",
          "When LIMIT is reached",
        ],
        answer: 1,
        why: "Each round runs on the previous round's rows; an empty round ends it.",
      },
      {
        q: "How long does a CTE exist?",
        options: ["Until the session ends", "For the one statement it belongs to", "Until it is dropped", "Until COMMIT"],
        answer: 1,
        why: "A CTE is part of a single statement. A view or temporary table lasts longer.",
      },
    ],
  },

  "sql-window": {
    title: "Window functions",
    minutes: 10,
    intro:
      "A window function computes over a set of related rows, like an aggregate, but keeps every row. Ranks, running totals and 'the previous row' all come from here.",
    blocks: [
      { t: "h", text: "OVER is the window" },
      {
        t: "code",
        lang: "sql",
        text: "SELECT department_id, name, salary,\n       AVG(salary)  OVER (PARTITION BY department_id) AS dept_avg,\n       DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS pos\nFROM employees;",
      },
      {
        t: "p",
        text: "PARTITION BY splits rows into groups, like GROUP BY, but without collapsing them. ORDER BY inside OVER sets the order within each group. Window functions run after WHERE, GROUP BY and HAVING, so to filter on them, compute them in a CTE or subquery first.",
      },
      { t: "h", text: "Three ranking functions" },
      {
        t: "table",
        caption: "Salaries 900, 800, 800, 700, ordered descending",
        head: ["Salary", "ROW_NUMBER", "RANK", "DENSE_RANK"],
        rows: [
          ["900", "1", "1", "1"],
          ["800", "2", "2", "2"],
          ["800", "3", "2", "2"],
          ["700", "4", "4", "3"],
        ],
      },
      {
        t: "code",
        lang: "sql",
        text: "WITH ranked AS (\n  SELECT department_id, name, salary,\n         DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS r\n  FROM employees\n)\nSELECT department_id, name, salary\nFROM ranked\nWHERE r <= 3;   -- top three distinct salaries per department",
      },
      { t: "h", text: "Looking at neighbours and running totals" },
      {
        t: "list",
        items: [
          "LAG(x) gives x from the previous row in the window order; LEAD(x) from the next. Both give NULL at the edges unless you pass a default.",
          "SUM(x) OVER (ORDER BY t) is a running total: by default the frame runs from the first row to the current one.",
          "With that default frame, rows tied on the ORDER BY value are added together. Write ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW for a strict row-by-row total.",
          "ROWS BETWEEN 6 PRECEDING AND CURRENT ROW gives a 7-row moving window.",
        ],
      },
    ],
    quiz: [
      {
        q: "Which function gives 1, 2, 2, 3 for values 90, 80, 80, 70 sorted descending?",
        options: ["ROW_NUMBER", "RANK", "DENSE_RANK", "NTILE"],
        answer: 2,
        why: "DENSE_RANK leaves no gaps after ties; RANK would give 1, 2, 2, 4.",
      },
      {
        q: "How does PARTITION BY differ from GROUP BY?",
        options: [
          "It is the same",
          "It groups rows for the calculation but keeps every row in the output",
          "It sorts rows",
          "It also collapses each group into one row but keeps the columns you did not group by",
        ],
        answer: 1,
        why: "Window functions keep rows; GROUP BY collapses each group into one row.",
      },
      {
        q: "Why can't you write WHERE RANK() OVER (...) <= 3?",
        options: [
          "RANK cannot be compared",
          "Window functions are computed after WHERE",
          "Window functions can only appear in a HAVING clause",
          "You need HAVING instead",
        ],
        answer: 1,
        why: "Compute the rank in a CTE or subquery, then filter the outer query.",
      },
      {
        q: "What does LAG(temp) return for the first row of the window?",
        options: ["0", "The first row's temp", "NULL, unless a default is given", "An error"],
        answer: 2,
        why: "There is no previous row, so the result is NULL or the default you pass as the third argument.",
      },
    ],
  },

  "sql-modify": {
    title: "Changing data",
    minutes: 8,
    intro:
      "INSERT, UPDATE and DELETE change what is stored. They are short to write and easy to get wrong, so the habit that matters most is checking which rows you will touch before you touch them.",
    blocks: [
      { t: "h", text: "The three statements" },
      {
        t: "code",
        lang: "sql",
        text: "INSERT INTO customers (name, city)\nVALUES ('Asha', 'Pune'), ('Ravi', 'Delhi');\n\nUPDATE orders\nSET status = 'sent', sent_at = NOW()\nWHERE id = 42;\n\nDELETE FROM sessions\nWHERE expires_at < NOW();",
      },
      {
        t: "p",
        text: "UPDATE and DELETE without WHERE change every row in the table. Before running one, run the same WHERE as a SELECT and look at the count. Inside a transaction you can also check the result and ROLLBACK if it is wrong.",
      },
      { t: "h", text: "Using other rows" },
      {
        t: "code",
        lang: "sql",
        text: "-- Swap two values in one pass\nUPDATE people\nSET sex = CASE sex WHEN 'm' THEN 'f' ELSE 'm' END;\n\n-- Keep the lowest id for each email (PostgreSQL)\nDELETE FROM person p\nUSING person q\nWHERE p.email = q.email\n  AND p.id > q.id;",
      },
      {
        t: "p",
        text: "Every SET expression reads the row as it was before the update, so SET a = b, b = a swaps in standard SQL. MySQL is the exception: it applies assignments left to right. Join syntax in UPDATE and DELETE differs by database: PostgreSQL uses FROM and USING, MySQL uses JOIN directly.",
      },
      { t: "h", text: "Upserts and RETURNING" },
      {
        t: "list",
        items: [
          "INSERT ... SELECT copies rows from a query.",
          "INSERT ... ON CONFLICT (key) DO UPDATE SET ... (PostgreSQL, SQLite) inserts or updates in one step. MySQL spells it ON DUPLICATE KEY UPDATE.",
          "RETURNING id (PostgreSQL, SQLite) gives back the changed rows, so you need no second query to learn a new id.",
          "TRUNCATE empties a table fast but skips row-level triggers; use DELETE when they must run.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does UPDATE accounts SET active = false do with no WHERE?",
        options: ["Nothing", "Updates every row", "Updates the first row", "Raises an error"],
        answer: 1,
        why: "No WHERE means every row matches.",
      },
      {
        q: "In standard SQL, UPDATE t SET a = b, b = a does what?",
        options: ["Sets both to the old b", "Swaps a and b", "Sets both to the old a", "Fails"],
        answer: 1,
        why: "Each expression sees the row before the update. MySQL is the exception and would set both to the old b.",
      },
      {
        q: "Which feature inserts a row, or updates it if the key already exists?",
        options: ["TRUNCATE", "An upsert such as ON CONFLICT DO UPDATE", "INSERT ... SELECT", "RETURNING"],
        answer: 1,
        why: "PostgreSQL and SQLite use ON CONFLICT; MySQL uses ON DUPLICATE KEY UPDATE.",
      },
      {
        q: "What is the safest first step before a DELETE with a complex WHERE?",
        options: [
          "Run it and check afterwards",
          "Run a SELECT COUNT(*) with the same WHERE",
          "Drop the indexes",
          "Add LIMIT 1",
        ],
        answer: 1,
        why: "Seeing which and how many rows match catches mistakes before any data is lost.",
      },
    ],
  },

  "sql-schema": {
    title: "Schema design and normalization",
    minutes: 10,
    intro:
      "A good schema stores each fact once, in a column with the right type, guarded by constraints. Then the database itself refuses bad data, instead of every program having to.",
    blocks: [
      { t: "h", text: "A table with guards" },
      {
        t: "code",
        lang: "sql",
        text: "CREATE TABLE orders (\n  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  customer_id BIGINT NOT NULL REFERENCES customers(id),\n  total       NUMERIC(10, 2) NOT NULL CHECK (total >= 0),\n  status      TEXT NOT NULL DEFAULT 'new',\n  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()\n);",
      },
      {
        t: "cards",
        items: [
          { title: "PRIMARY KEY", text: "Unique and not NULL; how a row is named." },
          { title: "FOREIGN KEY", text: "REFERENCES another table; a row cannot point at something missing." },
          { title: "UNIQUE", text: "No two rows share the value, for example an email." },
          { title: "CHECK", text: "A rule each row must meet, such as total >= 0." },
        ],
      },
      {
        t: "p",
        text: "Types matter: money in NUMERIC, never floating point, which cannot store 0.10 exactly. Times with a time zone. Dates as dates, not text, so they sort and compare correctly.",
      },
      { t: "h", text: "Relationships" },
      {
        t: "list",
        items: [
          "One-to-many: the 'many' side holds a foreign key. Each order has a customer_id.",
          "Many-to-many: a link table with two foreign keys, such as enrollments(student_id, course_id) with the pair as its primary key.",
          "One-to-one: a foreign key that is also UNIQUE.",
        ],
      },
      { t: "h", text: "Normal forms in plain words" },
      {
        t: "table",
        caption: "The first three normal forms",
        head: ["Form", "Rule", "Breaks it"],
        rows: [
          ["1NF", "One value per cell, no repeating columns", "tags = 'a,b,c' or phone1, phone2, phone3"],
          ["2NF", "Every column depends on the whole key", "course_name in enrollments(student_id, course_id)"],
          ["3NF", "No column depends on another non-key column", "customer_city stored on every order"],
        ],
      },
      {
        t: "p",
        text: "Duplicated facts drift apart: update a city in one order and not the others, and the data now disagrees with itself. Denormalising on purpose, for faster reads, is fine when you know the cost and keep the copies in sync.",
      },
    ],
    quiz: [
      {
        q: "How do you model students taking many courses, and courses having many students?",
        options: [
          "A course_ids text column on students",
          "A link table with student_id and course_id",
          "A foreign key from courses to students",
          "One big table with all columns",
        ],
        answer: 1,
        why: "Many-to-many needs a table where each row is one pairing.",
      },
      {
        q: "Which type should store prices?",
        options: ["FLOAT", "REAL", "NUMERIC / DECIMAL", "TEXT"],
        answer: 2,
        why: "Binary floats cannot represent most decimal fractions exactly.",
      },
      {
        q: "A column holding 'red,green,blue' breaks which normal form?",
        options: ["1NF", "2NF", "3NF", "None"],
        answer: 0,
        why: "1NF requires one atomic value per cell.",
      },
      {
        q: "What does a FOREIGN KEY prevent?",
        options: [
          "Two rows in the table from ever holding the same value in that column",
          "Rows that point at a parent row that does not exist",
          "NULL values",
          "Slow queries",
        ],
        answer: 1,
        why: "It enforces that each reference matches a real row in the parent table.",
      },
    ],
  },

  "sql-indexes": {
    title: "Indexes and query plans",
    minutes: 10,
    intro:
      "An index is a sorted copy of some columns with pointers back to the rows. It turns 'read the whole table' into 'jump to the right place', at the cost of space and slower writes.",
    blocks: [
      { t: "h", text: "What a B-tree index helps" },
      {
        t: "code",
        lang: "sql",
        text: "CREATE INDEX orders_customer_created_idx\n  ON orders (customer_id, created_at);",
      },
      {
        t: "list",
        items: [
          "Equality and range lookups: WHERE customer_id = 7 AND created_at >= '2026-01-01'.",
          "Sorting that matches the index order, so ORDER BY needs no separate sort.",
          "Joins on the indexed column.",
          "Primary keys and UNIQUE constraints get an index automatically; foreign keys do not in PostgreSQL.",
        ],
      },
      { t: "h", text: "Column order in a composite index" },
      {
        t: "p",
        text: "An index on (customer_id, created_at) is sorted by customer first, then by date within each customer, like a phone book sorted by surname then first name. It helps queries on customer_id alone, or on both. It helps little for created_at alone, just as a phone book cannot quickly find everyone named Asha.",
      },
      { t: "h", text: "When an index is not used" },
      {
        t: "cards",
        items: [
          { title: "Function on the column", text: "WHERE LOWER(email) = 'a@b.c' cannot use an index on email. Index the expression instead." },
          { title: "Leading wildcard", text: "LIKE '%son' cannot use a normal B-tree index; LIKE 'son%' can." },
          { title: "Most rows match", text: "If a query returns a large share of the table, reading it all is cheaper." },
          { title: "Stale statistics", text: "The planner guesses row counts from statistics; run ANALYZE after big loads." },
        ],
      },
      { t: "h", text: "Reading EXPLAIN" },
      {
        t: "code",
        lang: "sql",
        text: "EXPLAIN ANALYZE\nSELECT * FROM orders WHERE customer_id = 7;\n\n-- Index Scan using orders_customer_created_idx on orders\n--   (cost=0.43..8.45 rows=3 width=64) (actual time=0.02..0.03 rows=3 loops=1)",
      },
      {
        t: "p",
        text: "Look for Seq Scan on big tables where you expected an index, and for estimated rows far from actual rows: a bad estimate leads the planner to a bad plan. EXPLAIN ANALYZE really runs the query, so wrap writes in a transaction you roll back.",
      },
    ],
    quiz: [
      {
        q: "An index on (a, b) helps most with which filter?",
        options: ["WHERE b = 1", "WHERE a = 1", "WHERE a + b = 2", "WHERE b LIKE '%x'"],
        answer: 1,
        why: "The index is sorted by a first, so a lookup on a can jump straight there.",
      },
      {
        q: "Why can WHERE LOWER(email) = 'x' ignore an index on email?",
        options: [
          "LOWER is slow",
          "The index stores email, not LOWER(email)",
          "Indexes do not work on text",
          "Comparisons with strings never use indexes",
        ],
        answer: 1,
        why: "Create an expression index on LOWER(email) to cover it.",
      },
      {
        q: "What is a cost of adding an index?",
        options: [
          "Reads get slower",
          "Inserts and updates get slower and storage grows",
          "Queries that skip the indexed column start to fail",
          "Constraints stop working",
        ],
        answer: 1,
        why: "Every write must also update each index.",
      },
      {
        q: "What does EXPLAIN ANALYZE do that EXPLAIN does not?",
        options: [
          "Creates the index",
          "Runs the query and reports actual times and row counts",
          "Rewrites the query into a faster one and shows the new text",
          "Updates statistics",
        ],
        answer: 1,
        why: "It executes the statement, so be careful with writes.",
      },
    ],
  },

  "sql-transactions": {
    title: "Transactions and isolation",
    minutes: 10,
    intro:
      "A transaction groups statements so they succeed or fail together. Isolation decides what one transaction can see of another that runs at the same time.",
    blocks: [
      { t: "h", text: "All or nothing" },
      {
        t: "code",
        lang: "sql",
        text: "BEGIN;\nUPDATE accounts SET balance = balance - 500 WHERE id = 1;\nUPDATE accounts SET balance = balance + 500 WHERE id = 2;\nCOMMIT;   -- or ROLLBACK to undo both",
      },
      {
        t: "cards",
        items: [
          { title: "Atomic", text: "Both updates happen, or neither does, even if the server crashes in between." },
          { title: "Consistent", text: "Constraints hold when the transaction ends." },
          { title: "Isolated", text: "Concurrent transactions do not see each other's half-done work." },
          { title: "Durable", text: "After COMMIT returns, the change survives a crash." },
        ],
      },
      { t: "h", text: "What can go wrong between transactions" },
      {
        t: "table",
        caption: "Anomalies and the lowest standard level that prevents each",
        head: ["Anomaly", "What happens", "Prevented from"],
        rows: [
          ["Dirty read", "You see another transaction's uncommitted change", "READ COMMITTED"],
          ["Non-repeatable read", "Reading the same row twice gives different values", "REPEATABLE READ"],
          ["Phantom", "Re-running a query finds new rows", "SERIALIZABLE (PostgreSQL's REPEATABLE READ also stops it)"],
          ["Lost update", "Two read-modify-write cycles overwrite each other", "Row locks, or REPEATABLE READ in PostgreSQL"],
        ],
      },
      {
        t: "p",
        text: "PostgreSQL defaults to READ COMMITTED, MySQL's InnoDB to REPEATABLE READ. Higher levels give stronger promises but may abort a transaction with a serialization error; the program must then retry it.",
      },
      { t: "h", text: "Avoiding lost updates" },
      {
        t: "code",
        lang: "sql",
        text: "BEGIN;\nSELECT stock FROM products WHERE id = 9 FOR UPDATE;  -- lock the row\n-- the program checks stock here\nUPDATE products SET stock = stock - 1 WHERE id = 9;\nCOMMIT;",
      },
      {
        t: "list",
        items: [
          "Better still, let one statement do the check: UPDATE products SET stock = stock - 1 WHERE id = 9 AND stock > 0.",
          "Keep transactions short; locks are held until COMMIT or ROLLBACK.",
          "Two transactions locking rows in opposite orders can deadlock; the database aborts one. Lock in a fixed order.",
        ],
      },
    ],
    quiz: [
      {
        q: "A transfer's first UPDATE succeeds and the second fails. After ROLLBACK, what is stored?",
        options: ["Only the first change", "Neither change", "Both changes", "It depends on the isolation level"],
        answer: 1,
        why: "Atomicity: the whole transaction is undone.",
      },
      {
        q: "Seeing another transaction's uncommitted data is called...",
        options: ["A phantom", "A dirty read", "A deadlock", "A lost update"],
        answer: 1,
        why: "Dirty reads are only possible at READ UNCOMMITTED.",
      },
      {
        q: "What does SELECT ... FOR UPDATE do?",
        options: [
          "Updates the selected rows",
          "Locks the selected rows until the transaction ends",
          "Raises the whole session to the SERIALIZABLE level",
          "Creates an index",
        ],
        answer: 1,
        why: "Other transactions that try to change or lock those rows wait.",
      },
      {
        q: "A SERIALIZABLE transaction fails with a serialization error. What should the program do?",
        options: ["Ignore it", "Retry the transaction", "Lower the isolation level forever", "Commit anyway"],
        answer: 1,
        why: "The error means a conflict was detected; running the transaction again is the expected response.",
      },
    ],
  },
};
