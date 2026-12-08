import type { TopicCourse, TopicPractice } from "../topic.js";
import { LESSONS } from "./lessons.js";

// The ready-made SQL course: from a first SELECT to window functions, schema
// design, indexes and transactions. Practice links point at free pages:
// LeetCode's SQL problems and the PostgreSQL manual.

const lc = (slug: string, title: string, difficulty: TopicPractice["difficulty"], note: string): TopicPractice => ({
  key: `p:sql-${slug}`,
  title,
  url: `https://leetcode.com/problems/${slug}/`,
  difficulty,
  note,
});

const pg = (page: string, title: string, difficulty: TopicPractice["difficulty"], note: string): TopicPractice => ({
  key: `p:sql-pg-${page}`,
  title,
  url: `https://www.postgresql.org/docs/current/${page}.html`,
  difficulty,
  note,
});

export const sql: TopicCourse = {
  id: "sql",
  name: "SQL",
  summary:
    "Query and shape relational data: filtering, joins, aggregates, subqueries, CTEs and window functions, then changing data, designing tables, indexes and transactions. Each group has a lesson, a quiz and real problems to solve.",
  aliases: ["sql", "postgres", "postgresql", "mysql", "sqlite", "databases", "database", "queries", "relational databases"],
  goal: "Write correct, readable SQL and reason about how a database runs it",
  level: "Beginner",
  version: 1,
  groups: [
    {
      id: "sql-select",
      name: "SELECT and filtering",
      about: "Pick columns, filter rows with WHERE, combine conditions with AND, OR, IN, BETWEEN and LIKE.",
      practice: [
        lc("big-countries", "Big Countries", "Easy", "Two conditions joined with OR."),
        lc("recyclable-and-low-fat-products", "Recyclable and Low Fat Products", "Easy", "Filter on two flag columns."),
        lc("article-views-i", "Article Views I", "Easy", "Compare two columns of the same row, then remove repeats."),
        pg("tutorial-select", "PostgreSQL tutorial: querying a table", "Easy", "Read and try each query in the official tutorial."),
      ],
    },
    {
      id: "sql-sorting",
      name: "Sorting and limits",
      about: "Order results with ORDER BY, break ties, remove duplicates with DISTINCT and page through rows with LIMIT and OFFSET.",
      after: ["sql-select"],
      practice: [
        lc("not-boring-movies", "Not Boring Movies", "Easy", "Filter on odd ids, then sort by rating descending."),
        lc("second-highest-salary", "Second Highest Salary", "Medium", "DISTINCT, ORDER BY and OFFSET, and return NULL when there is none."),
        pg("queries-order", "PostgreSQL docs: sorting rows", "Easy", "How NULLS FIRST and NULLS LAST work."),
        pg("queries-limit", "PostgreSQL docs: LIMIT and OFFSET", "Easy", "Why LIMIT without ORDER BY is unpredictable."),
      ],
    },
    {
      id: "sql-nulls-case",
      name: "NULLs and CASE",
      about: "How NULL behaves in comparisons and logic, IS NULL, COALESCE, and branching inside a query with CASE.",
      after: ["sql-select"],
      practice: [
        lc("find-customer-referee", "Find Customer Referee", "Easy", "A filter that silently drops NULL rows unless you handle them."),
        lc("triangle-judgement", "Triangle Judgement", "Easy", "A CASE expression that returns Yes or No."),
        lc("tree-node", "Tree Node", "Medium", "Label each row Root, Inner or Leaf with CASE."),
        pg("functions-conditional", "PostgreSQL docs: CASE, COALESCE and NULLIF", "Easy", "The conditional expressions in one page."),
      ],
    },
    {
      id: "sql-aggregates",
      name: "Aggregates, GROUP BY and HAVING",
      about: "Summarise rows with COUNT, SUM, AVG, MIN and MAX, group them with GROUP BY and filter groups with HAVING.",
      after: ["sql-sorting", "sql-nulls-case"],
      practice: [
        lc("duplicate-emails", "Duplicate Emails", "Easy", "GROUP BY with a HAVING count."),
        lc("classes-more-than-5-students", "Classes More Than 5 Students", "Easy", "Count per group, keep the big groups."),
        lc("customer-placing-the-largest-number-of-orders", "Customer Placing the Largest Number of Orders", "Easy", "Group, sort by the count, take one."),
        lc("monthly-transactions-i", "Monthly Transactions I", "Medium", "Group by two keys and count conditionally."),
        pg("tutorial-agg", "PostgreSQL tutorial: aggregate functions", "Easy", "WHERE versus HAVING, explained by the manual."),
      ],
    },
    {
      id: "sql-joins",
      name: "Joins",
      about: "Combine tables with INNER, LEFT and self joins, and find rows with no match.",
      after: ["sql-select"],
      practice: [
        lc("combine-two-tables", "Combine Two Tables", "Easy", "A LEFT JOIN that keeps people without an address."),
        lc("customers-who-never-order", "Customers Who Never Order", "Easy", "Find rows with no match."),
        lc("employees-earning-more-than-their-managers", "Employees Earning More Than Their Managers", "Easy", "Join a table to itself."),
        lc("rising-temperature", "Rising Temperature", "Easy", "A self join on dates one day apart."),
        pg("tutorial-join", "PostgreSQL tutorial: joins between tables", "Easy", "Inner, outer and self joins with examples."),
      ],
    },
    {
      id: "sql-subqueries",
      name: "Subqueries",
      about: "Queries inside queries: scalar subqueries, IN and EXISTS, correlated subqueries and derived tables.",
      after: ["sql-aggregates", "sql-joins"],
      practice: [
        lc("nth-highest-salary", "Nth Highest Salary", "Medium", "Generalise the second highest salary."),
        lc("department-highest-salary", "Department Highest Salary", "Medium", "Match each row against its group's maximum."),
        lc("managers-with-at-least-5-direct-reports", "Managers with at Least 5 Direct Reports", "Medium", "Group in a subquery, then join or filter with IN."),
        pg("functions-subquery", "PostgreSQL docs: subquery expressions", "Medium", "EXISTS, IN, ANY and ALL, and how each treats NULL."),
      ],
    },
    {
      id: "sql-ctes",
      name: "Common table expressions",
      about: "Name steps of a query with WITH, chain them, and walk hierarchies with recursive CTEs.",
      after: ["sql-subqueries"],
      practice: [
        lc("game-play-analysis-iv", "Game Play Analysis IV", "Medium", "Find each player's first day in one step, then check the next day."),
        lc("immediate-food-delivery-ii", "Immediate Food Delivery II", "Medium", "First orders in a CTE, then a percentage."),
        lc("confirmation-rate", "Confirmation Rate", "Medium", "Build the rate per user in named steps."),
        pg("queries-with", "PostgreSQL docs: WITH queries", "Medium", "Includes recursive queries over a tree."),
      ],
    },
    {
      id: "sql-window",
      name: "Window functions",
      about: "ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD and running totals with OVER, PARTITION BY and frames.",
      after: ["sql-aggregates", "sql-ctes"],
      practice: [
        lc("rank-scores", "Rank Scores", "Medium", "DENSE_RANK over the scores."),
        lc("consecutive-numbers", "Consecutive Numbers", "Medium", "LAG and LEAD, or a self join."),
        lc("department-top-three-salaries", "Department Top Three Salaries", "Hard", "Rank inside each department, keep the top three."),
        lc("last-person-to-fit-in-the-bus", "Last Person to Fit in the Bus", "Medium", "A running total in boarding order."),
        pg("tutorial-window", "PostgreSQL tutorial: window functions", "Medium", "PARTITION BY, ORDER BY and frames."),
      ],
    },
    {
      id: "sql-modify",
      name: "Changing data",
      about: "INSERT, UPDATE and DELETE safely, upserts, and returning the rows you changed.",
      after: ["sql-select"],
      practice: [
        lc("swap-salary", "Swap Salary", "Easy", "One UPDATE with a CASE, no temporary table."),
        lc("delete-duplicate-emails", "Delete Duplicate Emails", "Easy", "A DELETE that keeps the smallest id."),
        pg("dml-insert", "PostgreSQL docs: inserting data", "Easy", "Single rows, many rows and INSERT ... SELECT."),
        pg("dml-returning", "PostgreSQL docs: returning data from changed rows", "Easy", "RETURNING on INSERT, UPDATE and DELETE."),
      ],
    },
    {
      id: "sql-schema",
      name: "Schema design and normalization",
      about: "Tables, data types, keys and constraints, one-to-many and many-to-many links, and normal forms.",
      after: ["sql-joins", "sql-modify"],
      practice: [
        pg("ddl-basics", "PostgreSQL docs: table basics", "Easy", "Create and drop tables."),
        pg("ddl-constraints", "PostgreSQL docs: constraints", "Medium", "CHECK, NOT NULL, UNIQUE, primary and foreign keys."),
        pg("datatype", "PostgreSQL docs: data types", "Easy", "Pick the right type for money, time and text."),
      ],
    },
    {
      id: "sql-indexes",
      name: "Indexes and query plans",
      about: "How B-tree indexes speed up lookups, composite index order, and reading EXPLAIN output.",
      after: ["sql-schema", "sql-subqueries"],
      practice: [
        pg("indexes-intro", "PostgreSQL docs: introduction to indexes", "Easy", "What an index costs and buys."),
        pg("indexes-multicolumn", "PostgreSQL docs: multicolumn indexes", "Medium", "Why column order matters."),
        pg("using-explain", "PostgreSQL docs: using EXPLAIN", "Hard", "Read plans, costs and actual row counts."),
      ],
    },
    {
      id: "sql-transactions",
      name: "Transactions and isolation",
      about: "BEGIN, COMMIT and ROLLBACK, the ACID promises, isolation levels and the anomalies they prevent.",
      after: ["sql-modify"],
      practice: [
        pg("tutorial-transactions", "PostgreSQL tutorial: transactions", "Easy", "A bank transfer, all or nothing."),
        pg("transaction-iso", "PostgreSQL docs: transaction isolation", "Hard", "Which anomalies each level allows."),
        pg("explicit-locking", "PostgreSQL docs: explicit locking", "Hard", "Row locks, SELECT ... FOR UPDATE and deadlocks."),
      ],
    },
  ],
  lessons: LESSONS,
};
