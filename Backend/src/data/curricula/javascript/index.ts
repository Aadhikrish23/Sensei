import type { TopicCourse } from "../topic.js";
import { JS_LESSONS } from "./lessons.js";

// The ready-made JavaScript course: from values and variables to async code,
// modules, the DOM and tests. Lessons live in lessons.ts, keyed by group id.

const ex = (slug: string) => `https://exercism.org/tracks/javascript/exercises/${slug}`;
const info = (slug: string) => `https://javascript.info/${slug}`;
const mdn = (path: string) => `https://developer.mozilla.org/en-US/docs/Web/JavaScript/${path}`;

export const javascript: TopicCourse = {
  id: "javascript",
  name: "JavaScript",
  summary:
    "Modern JavaScript in 16 groups, from values and functions to closures, classes, async code, modules, the DOM and testing. Each group has a lesson, a quiz, practice tasks and a checkpoint.",
  aliases: ["javascript", "js", "ecmascript", "es6", "modern javascript", "learn javascript", "web development"],
  goal: "Write and test modern JavaScript with confidence",
  level: "Beginner",
  version: 1,
  groups: [
    {
      id: "js-basics",
      name: "Values, variables and types",
      about: "let and const, the primitive types, typeof, and how JavaScript converts between types.",
      practice: [
        { key: "p:js-variables", title: "Variables tasks", url: info("variables"), difficulty: "Easy", note: "Short tasks on naming and declaring variables." },
        { key: "p:js-types", title: "Data types tasks", url: info("types"), difficulty: "Easy", note: "Predict what template strings print." },
        { key: "p:js-lasagna", title: "Lucian's Luscious Lasagna", url: ex("lasagna"), difficulty: "Easy", note: "Constants, functions and arithmetic." },
        { key: "p:js-string-tasks", title: "Strings tasks", url: info("string"), difficulty: "Easy", note: "Capitalise, check for spam, truncate." },
        { key: "p:js-reverse-string", title: "Reverse String", url: ex("reverse-string"), difficulty: "Easy", note: "A one-liner once you know the string methods." },
      ],
    },
    {
      id: "js-control-flow",
      name: "Operators and control flow",
      about: "Comparison, logical operators, if/else, switch and loops.",
      after: ["js-basics"],
      practice: [
        { key: "p:js-comparison", title: "Comparisons tasks", url: info("comparison"), difficulty: "Easy", note: "Predict the result of mixed-type comparisons." },
        { key: "p:js-logical", title: "Logical operators tasks", url: info("logical-operators"), difficulty: "Easy", note: "What || and && really return." },
        { key: "p:js-loops", title: "Loops tasks", url: info("while-for"), difficulty: "Easy", note: "Write and trace for and while loops." },
        { key: "p:js-leap", title: "Leap", url: ex("leap"), difficulty: "Easy", note: "Combine conditions into one boolean." },
        { key: "p:js-raindrops", title: "Raindrops", url: ex("raindrops"), difficulty: "Easy", note: "Branches and string building." },
      ],
    },
    {
      id: "js-functions",
      name: "Functions",
      about: "Declarations, expressions, arrow functions, parameters, defaults and return values.",
      after: ["js-control-flow"],
      practice: [
        { key: "p:js-function-basics", title: "Function basics tasks", url: info("function-basics"), difficulty: "Easy", note: "Rewrite functions and handle missing arguments." },
        { key: "p:js-arrow-basics", title: "Arrow functions tasks", url: info("arrow-functions-basics"), difficulty: "Easy", note: "Turn function expressions into arrows." },
        { key: "p:js-fruit-picker", title: "Fruit Picker", url: ex("fruit-picker"), difficulty: "Medium", note: "Pass functions as callbacks." },
      ],
    },
    {
      id: "js-arrays",
      name: "Arrays and array methods",
      about: "Building and changing arrays; map, filter, reduce, find and sort.",
      after: ["js-functions"],
      practice: [
        { key: "p:js-array-tasks", title: "Arrays tasks", url: info("array"), difficulty: "Easy", note: "Basic array operations." },
        { key: "p:js-array-methods", title: "Array methods tasks", url: info("array-methods"), difficulty: "Medium", note: "Filter ranges, sort, map to names." },
        { key: "p:js-elyses-enchantments", title: "Elyse's Enchantments", url: ex("elyses-enchantments"), difficulty: "Easy", note: "Read and change a stack of cards." },
        { key: "p:js-bird-watcher", title: "Bird Watcher", url: ex("bird-watcher"), difficulty: "Easy", note: "Loop over counts." },
      ],
    },
    {
      id: "js-objects",
      name: "Objects",
      about: "Object literals, property access, references and copying, methods and this.",
      after: ["js-functions"],
      practice: [
        { key: "p:js-object-tasks", title: "Objects tasks", url: info("object"), difficulty: "Easy", note: "Create, check and sum objects." },
        { key: "p:js-object-methods", title: "Object methods and this tasks", url: info("object-methods"), difficulty: "Medium", note: "A calculator and a chained ladder." },
        { key: "p:js-high-score-board", title: "High Score Board", url: ex("high-score-board"), difficulty: "Easy", note: "Add, update and remove keys." },
      ],
    },
    {
      id: "js-scope-closures",
      name: "Scope and closures",
      about: "Block scope, the scope chain, closures and functions that remember state.",
      after: ["js-functions"],
      practice: [
        { key: "p:js-closure-tasks", title: "Closure tasks", url: info("closure"), difficulty: "Medium", note: "Counters, sum(a)(b), and filters by range." },
        { key: "p:js-mdn-closures", title: "MDN guide: Closures", url: mdn("Guide/Closures"), difficulty: "Medium", note: "Read the loop pitfall section closely." },
        { key: "p:js-coordinate-transformation", title: "Coordinate Transformation", url: ex("coordinate-transformation"), difficulty: "Medium", note: "Return functions that keep their settings." },
      ],
    },
    {
      id: "js-modern-syntax",
      name: "Destructuring, spread, Map and Set",
      about: "Destructuring, rest and spread, optional chaining, and the Map and Set collections.",
      after: ["js-arrays", "js-objects"],
      practice: [
        { key: "p:js-destructuring", title: "Destructuring tasks", url: info("destructuring-assignment"), difficulty: "Easy", note: "Pull values out of objects and arrays." },
        { key: "p:js-map-set", title: "Map and Set tasks", url: info("map-set"), difficulty: "Medium", note: "Unique values and anagram filtering." },
        { key: "p:js-destructured-enchantments", title: "Elyse's Destructured Enchantments", url: ex("elyses-destructured-enchantments"), difficulty: "Easy", note: "Destructuring and spread on arrays." },
      ],
    },
    {
      id: "js-classes",
      name: "Prototypes and classes",
      about: "The prototype chain, class syntax, constructors, inheritance and getters.",
      after: ["js-objects", "js-scope-closures"],
      practice: [
        { key: "p:js-prototype-tasks", title: "Prototype inheritance tasks", url: info("prototype-inheritance"), difficulty: "Medium", note: "Follow lookups along the chain." },
        { key: "p:js-class-tasks", title: "Class basics tasks", url: info("class"), difficulty: "Medium", note: "Rewrite a function-based clock as a class." },
        { key: "p:js-windowing-system", title: "Windowing System", url: ex("windowing-system"), difficulty: "Medium", note: "Constructors and prototype methods." },
      ],
    },
    {
      id: "js-errors",
      name: "Errors and debugging",
      about: "throw, try/catch/finally, custom error classes and reading stack traces.",
      after: ["js-classes"],
      practice: [
        { key: "p:js-try-catch", title: "try...catch tasks", url: info("try-catch"), difficulty: "Easy", note: "When does finally run?" },
        { key: "p:js-custom-errors", title: "Custom errors tasks", url: info("custom-errors"), difficulty: "Medium", note: "Extend Error properly." },
        { key: "p:js-factory-sensors", title: "Factory Sensors", url: ex("factory-sensors"), difficulty: "Medium", note: "Throw and catch your own error types." },
      ],
    },
    {
      id: "js-async-basics",
      name: "Callbacks, the event loop and promises",
      about: "How JavaScript runs one thing at a time, timers, callbacks and promise chains.",
      after: ["js-scope-closures", "js-errors"],
      practice: [
        { key: "p:js-promise-basics", title: "Promise basics tasks", url: info("promise-basics"), difficulty: "Medium", note: "Write a delay() that returns a promise." },
        { key: "p:js-promise-chaining", title: "Promise chaining tasks", url: info("promise-chaining"), difficulty: "Medium", note: "then versus a second argument." },
        { key: "p:js-mdn-promises", title: "MDN guide: Using promises", url: mdn("Guide/Using_promises"), difficulty: "Medium", note: "Chaining and error propagation." },
        { key: "p:js-translation-service", title: "Translation Service", url: ex("translation-service"), difficulty: "Medium", note: "Compose promises and retry." },
      ],
    },
    {
      id: "js-async-await",
      name: "async and await",
      about: "Writing promise code that reads top to bottom, errors, and running work in parallel.",
      after: ["js-async-basics"],
      practice: [
        { key: "p:js-async-await-tasks", title: "async/await tasks", url: info("async-await"), difficulty: "Medium", note: "Rewrite promise chains with await." },
        { key: "p:js-promise-api", title: "Promise API", url: info("promise-api"), difficulty: "Medium", note: "Promise.all, allSettled, race and any." },
      ],
    },
    {
      id: "js-modules",
      name: "Modules",
      about: "import and export, default versus named exports, and how modules load.",
      after: ["js-modern-syntax"],
      practice: [
        { key: "p:js-modules-intro", title: "Modules introduction", url: info("modules-intro"), difficulty: "Easy", note: "How a module differs from a script." },
        { key: "p:js-import-export", title: "Export and import", url: info("import-export"), difficulty: "Easy", note: "Every form of the syntax." },
        { key: "p:js-mdn-modules", title: "MDN guide: JavaScript modules", url: mdn("Guide/Modules"), difficulty: "Medium", note: "Dynamic import and module scripts in HTML." },
      ],
    },
    {
      id: "js-dom",
      name: "The DOM",
      about: "Finding elements, changing text, classes and attributes, and building elements.",
      after: ["js-modern-syntax", "js-scope-closures"],
      practice: [
        { key: "p:js-dom-searching", title: "Searching the DOM tasks", url: info("searching-elements-dom"), difficulty: "Easy", note: "querySelector and friends." },
        { key: "p:js-dom-modifying", title: "Modifying the document tasks", url: info("modifying-document"), difficulty: "Medium", note: "Build a list and a tree from data." },
        { key: "p:js-dom-attributes", title: "Attributes and properties tasks", url: info("dom-attributes-and-properties"), difficulty: "Easy", note: "Read data- attributes and style links." },
      ],
    },
    {
      id: "js-events",
      name: "Events",
      about: "addEventListener, the event object, bubbling, delegation and default actions.",
      after: ["js-dom"],
      practice: [
        { key: "p:js-events-intro", title: "Introduction to events tasks", url: info("introduction-browser-events"), difficulty: "Easy", note: "Hide and toggle elements on click." },
        { key: "p:js-event-delegation", title: "Event delegation tasks", url: info("event-delegation"), difficulty: "Medium", note: "One listener for a whole tree or table." },
        { key: "p:js-default-actions", title: "Browser default actions tasks", url: info("default-browser-action"), difficulty: "Medium", note: "Catch link clicks with preventDefault." },
      ],
    },
    {
      id: "js-fetch",
      name: "Fetch and JSON",
      about: "Calling HTTP APIs with fetch, checking responses, and reading and writing JSON.",
      after: ["js-async-await", "js-events"],
      practice: [
        { key: "p:js-json-tasks", title: "JSON methods tasks", url: info("json"), difficulty: "Easy", note: "stringify, replacers and circular references." },
        { key: "p:js-fetch-tasks", title: "Fetch tasks", url: info("fetch"), difficulty: "Medium", note: "Fetch several GitHub users in parallel." },
        { key: "p:js-mdn-using-fetch", title: "MDN guide: Using the Fetch API", url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch", difficulty: "Medium", note: "Headers, bodies and error handling." },
      ],
    },
    {
      id: "js-testing",
      name: "Testing",
      about: "Unit tests with Vitest or Jest: expectations, testing async code, and mocks.",
      after: ["js-modules", "js-async-await"],
      practice: [
        { key: "p:js-vitest-guide", title: "Vitest: Getting started", url: "https://vitest.dev/guide/", difficulty: "Easy", note: "Install Vitest and write a first test." },
        { key: "p:js-jest-async", title: "Jest: Testing asynchronous code", url: "https://jestjs.io/docs/asynchronous", difficulty: "Medium", note: "Promises, async/await and resolves/rejects." },
        { key: "p:js-jest-mocks", title: "Jest: Mock functions", url: "https://jestjs.io/docs/mock-functions", difficulty: "Medium", note: "Check how a callback was called." },
      ],
    },
  ],
  lessons: JS_LESSONS,
};
