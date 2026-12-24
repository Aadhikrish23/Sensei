-- A problem already solved in Sensei's own editor also counts in the ready-made
-- course it belongs to. Only unfinished items change, and nothing is removed.
UPDATE "Item" AS i
SET "status" = 'DONE', "completedAt" = s."solvedAt"
FROM "CourseModule" m, "Course" c, "ProblemState" s,
  (VALUES
    ('two-sum', 'p:two-sum'),
    ('contains-duplicate', 'p:contains-duplicate'),
    ('valid-parentheses', 'p:valid-parentheses'),
    ('best-time-to-buy-stock', 'p:best-time-to-buy-and-sell-stock'),
    ('binary-search', 'p:binary-search'),
    ('maximum-subarray', 'p:maximum-subarray'),
    ('merge-intervals', 'p:merge-intervals'),
    ('longest-unique-substring', 'p:longest-substring-without-repeating-characters'),
    ('product-except-self', 'p:product-of-array-except-self'),
    ('number-of-islands', 'p:number-of-islands'),
    ('coin-change', 'p:coin-change'),
    ('trapping-rain-water', 'p:trapping-rain-water')
  ) AS pair("problemId", "itemKey")
WHERE i."moduleId" = m."id"
  AND m."courseId" = c."id"
  AND c."curriculum" = 'dsa'
  AND s."userId" = c."userId"
  AND s."problemId" = pair."problemId"
  AND i."key" = pair."itemKey"
  AND s."solvedAt" IS NOT NULL
  AND i."status" <> 'DONE';
