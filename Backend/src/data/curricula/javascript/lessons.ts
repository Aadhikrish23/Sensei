import type { Lesson } from "../lesson.types.js";

// One lesson per group of the JavaScript course, written for Sensei.
// Keys are group ids; every quiz answer must point at a real option.

export const JS_LESSONS: Record<string, Lesson> = {
  "js-basics": {
    title: "Values, variables and types",
    minutes: 9,
    intro:
      "Every program moves values around. JavaScript has a handful of value types, two everyday ways to name a value, and some surprising rules for turning one type into another.",
    blocks: [
      { t: "h", text: "Naming values: const and let" },
      {
        t: "p",
        text: "Use const when a name will always point at the same value, and let when you will reassign it. The old var keyword still works but ignores blocks, so leave it in old code.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'const taxRate = 0.2;       // never reassigned\nlet total = 100;           // will change\ntotal = total * (1 + taxRate);\n\nconst user = { name: "Ana" };\nuser.name = "Bo";          // fine: the object changes, the name does not',
      },
      { t: "h", text: "The primitive types" },
      {
        t: "table",
        caption: "What typeof reports",
        head: ["Value", "Type", "typeof"],
        rows: [
          ["42, 3.14, NaN", "number", '"number"'],
          ["10n", "bigint", '"bigint"'],
          ['"hi", `hi`', "string", '"string"'],
          ["true, false", "boolean", '"boolean"'],
          ["undefined", "undefined", '"undefined"'],
          ["null", "null", '"object" (a historic bug)'],
          ["Symbol()", "symbol", '"symbol"'],
          ["{}, [], functions", "object", '"object" or "function"'],
        ],
      },
      { t: "h", text: "Strings and template literals" },
      {
        t: "p",
        text: "Backtick strings can span lines and drop values in with ${...}. Strings never change in place: methods like toUpperCase or slice return a new string.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'const name = "Ana";\nconst greeting = `Hello, ${name}! You have ${2 + 3} messages.`;\n"hello".toUpperCase();   // "HELLO"\n"hello".slice(1, 3);     // "el"',
      },
      { t: "h", text: "Conversion: explicit beats implicit" },
      {
        t: "p",
        text: "Operators convert types for you, and not always the way you expect. + joins when either side is a string; the other maths operators turn both sides into numbers. Convert on purpose with Number(), String() and Boolean().",
      },
      {
        t: "code",
        lang: "javascript",
        text: '"5" + 1        // "51"\n"5" - 1        // 4\nNumber("42")   // 42\nNumber("4x")   // NaN\n0.1 + 0.2      // 0.30000000000000004',
      },
      {
        t: "cards",
        items: [
          { title: "Falsy values", text: 'false, 0, -0, 0n, "", null, undefined and NaN. Everything else is truthy, including "0" and [].' },
          { title: "null vs undefined", text: "undefined means 'never set'; null means 'deliberately empty'." },
          { title: "NaN", text: "Not equal even to itself. Test with Number.isNaN(x)." },
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Reading a number from a form and adding it: the value is a string, so you get joining, not adding.",
          "Thinking const makes an object frozen. It only stops reassignment.",
          "Comparing money with floats. Count in cents (integers) instead.",
        ],
      },
    ],
    quiz: [
      {
        q: 'What does "3" + 4 evaluate to?',
        options: ["7", '"34"', "NaN", "An error"],
        answer: 1,
        why: "When either side of + is a string, JavaScript converts the other side to a string and joins them.",
      },
      {
        q: "Which value is truthy?",
        options: ["0", '""', '"0"', "null"],
        answer: 2,
        why: "Any non-empty string is truthy, even one containing the character zero.",
      },
      {
        q: "const list = [1]; list.push(2); What happens?",
        options: ["TypeError: assignment to constant", "list is now [1, 2]", "list stays [1]", "A new array is created"],
        answer: 1,
        why: "const stops the name being reassigned; the array it points at can still be changed.",
      },
      {
        q: "What does typeof null return?",
        options: ['"null"', '"undefined"', '"object"', '"none"'],
        answer: 2,
        why: "A long-standing quirk kept for compatibility: typeof null is \"object\".",
      },
    ],
  },

  "js-control-flow": {
    title: "Operators and control flow",
    minutes: 9,
    intro:
      "Programs make decisions and repeat work. This lesson covers comparisons, the logical operators and what they really return, and the loop forms you will use daily.",
    blocks: [
      { t: "h", text: "Compare with === by default" },
      {
        t: "p",
        text: "== converts types before comparing, which leads to results like 0 == \"\" being true. === compares type and value with no conversion. Use === and !== unless you have a specific reason not to.",
      },
      {
        t: "code",
        lang: "javascript",
        text: '0 == ""        // true  (both become 0)\n0 === ""       // false\nnull == undefined   // true, the one handy use of ==\nnull === undefined  // false',
      },
      { t: "h", text: "&&, || and ?? return values, not just booleans" },
      {
        t: "p",
        text: "a || b returns the first truthy operand, a && b the first falsy one, and a ?? b returns b only when a is null or undefined. That makes ?? the right choice for defaults where 0 or \"\" are valid values.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'const count = 0;\ncount || 10    // 10  (0 is falsy, so it is skipped)\ncount ?? 10    // 0   (0 is not null or undefined)\nuser && user.name   // name if user exists, else user',
      },
      { t: "h", text: "Branches" },
      {
        t: "code",
        lang: "javascript",
        text: 'function grade(score) {\n  if (score >= 90) return "A";\n  else if (score >= 75) return "B";\n  return "C";\n}\n\nconst label = age >= 18 ? "adult" : "minor";\n\nswitch (day) {\n  case "sat":\n  case "sun":\n    rest();\n    break;          // without break, execution falls through\n  default:\n    work();\n}',
      },
      { t: "h", text: "Loops" },
      {
        t: "cards",
        items: [
          { title: "for", text: "When you need the index or a custom step." },
          { title: "for...of", text: "Values of an array, string, Map or Set. Your default for arrays." },
          { title: "for...in", text: "Keys of an object. Avoid it on arrays." },
          { title: "while", text: "When you do not know how many times in advance." },
        ],
      },
      {
        t: "code",
        lang: "javascript",
        text: "for (let i = 0; i < 3; i++) console.log(i);\n\nfor (const fruit of [\"apple\", \"pear\"]) console.log(fruit);\n\nlet n = 100;\nwhile (n > 1) n = n / 2;   // break and continue work in every loop",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Using || for a default when 0, \"\" or false is a legal value.",
          "Forgetting break in a switch case.",
          "Off-by-one bounds: i <= arr.length reads one past the end.",
        ],
      },
    ],
    quiz: [
      {
        q: 'What does 0 || "none" evaluate to?',
        options: ["0", '"none"', "true", "false"],
        answer: 1,
        why: "|| returns the first truthy operand; 0 is falsy, so it moves on to \"none\".",
      },
      {
        q: 'What does 0 ?? "none" evaluate to?',
        options: ["0", '"none"', "null", "undefined"],
        answer: 0,
        why: "?? only falls back when the left side is null or undefined, and 0 is neither.",
      },
      {
        q: "Which loop gives you the values of an array most directly?",
        options: ["for...in", "for...of", "do...while", "switch"],
        answer: 1,
        why: "for...of walks the values of any iterable. for...in walks keys and is meant for objects.",
      },
      {
        q: 'Is "1" === 1 true or false?',
        options: ["true", "false", "It throws", "It depends on the browser"],
        answer: 1,
        why: "=== does no conversion, and a string is a different type from a number.",
      },
    ],
  },

  "js-functions": {
    title: "Functions",
    minutes: 9,
    intro:
      "Functions package up work so you can name it, reuse it and pass it around. In JavaScript functions are values: you can store them, pass them in and return them.",
    blocks: [
      { t: "h", text: "Three ways to write one" },
      {
        t: "code",
        lang: "javascript",
        text: "// Declaration: hoisted, so callable before this line\nfunction add(a, b) {\n  return a + b;\n}\n\n// Expression: a function stored in a variable\nconst sub = function (a, b) {\n  return a - b;\n};\n\n// Arrow: short, and has no own this\nconst double = (n) => n * 2;          // implicit return\nconst toPoint = (x, y) => ({ x, y });  // wrap an object in ()",
      },
      { t: "h", text: "Parameters" },
      {
        t: "p",
        text: "A missing argument is undefined. Defaults fill it in, rest parameters gather the extras into a real array.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'function greet(name = "friend") {\n  return `Hi, ${name}`;\n}\ngreet();        // "Hi, friend"\n\nfunction sum(...nums) {\n  let total = 0;\n  for (const n of nums) total += n;\n  return total;\n}\nsum(1, 2, 3);   // 6',
      },
      { t: "h", text: "Functions as values" },
      {
        t: "p",
        text: "A function that takes or returns another function is called higher-order. Callbacks, array methods and event handlers all rely on this.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "function repeat(times, action) {\n  for (let i = 0; i < times; i++) action(i);\n}\nrepeat(3, (i) => console.log(`round ${i}`));",
      },
      {
        t: "cards",
        items: [
          { title: "Return early", text: "Handle bad input first and return; the main path stays unindented." },
          { title: "No return means undefined", text: "A function without a return statement gives back undefined." },
          { title: "Keep them small", text: "One job per function makes naming and testing easy." },
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Writing an arrow with braces and forgetting return: (n) => { n * 2 } returns undefined.",
          "Passing handler() instead of handler: the first calls it now and passes its result.",
          "Calling a function expression before the line that defines it.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does const f = (n) => { n * 2 }; f(3) return?",
        options: ["6", "undefined", "NaN", "An error"],
        answer: 1,
        why: "With braces, an arrow needs an explicit return. Without one it returns undefined.",
      },
      {
        q: "Which kind of function can be called before the line it is written on?",
        options: ["A function declaration", "An arrow function in a const", "A function expression in a let", "None of them"],
        answer: 0,
        why: "Declarations are hoisted whole. Functions stored in const or let are not available before their line.",
      },
      {
        q: "function f(a, b = 5) { return a + b } — what is f(1)?",
        options: ["1", "NaN", "6", "undefined"],
        answer: 2,
        why: "b is missing, so its default 5 is used: 1 + 5 is 6.",
      },
      {
        q: "In function sum(...nums), what is nums?",
        options: ["The first argument", "An array of all arguments", "An array-like arguments object", "A string"],
        answer: 1,
        why: "A rest parameter collects the remaining arguments into a real array.",
      },
    ],
  },

  "js-arrays": {
    title: "Arrays and array methods",
    minutes: 10,
    intro:
      "Arrays hold ordered lists. Their built-in methods let you describe what you want, such as 'keep the adults' or 'add up the prices', instead of writing every loop by hand.",
    blocks: [
      { t: "h", text: "Changing an array" },
      {
        t: "code",
        lang: "javascript",
        text: "const a = [1, 2, 3];\na.push(4);       // add at the end   -> [1, 2, 3, 4]\na.pop();         // remove the end   -> 4\na.unshift(0);    // add at the start -> [0, 1, 2, 3]\na.shift();       // remove the start -> 0\na.at(-1);        // last item        -> 3\na.includes(2);   // true",
      },
      { t: "h", text: "The big three: map, filter, reduce" },
      {
        t: "code",
        lang: "javascript",
        text: 'const items = [\n  { name: "pen", price: 2, stock: 10 },\n  { name: "book", price: 12, stock: 0 },\n  { name: "bag", price: 30, stock: 4 },\n];\n\nconst names   = items.map((it) => it.name);              // ["pen", "book", "bag"]\nconst inStock = items.filter((it) => it.stock > 0);      // pen and bag\nconst value   = inStock.reduce((sum, it) => sum + it.price * it.stock, 0); // 140',
      },
      {
        t: "table",
        caption: "Picking the right method",
        head: ["You want", "Use", "Returns"],
        rows: [
          ["Transform every item", "map", "A new array, same length"],
          ["Keep some items", "filter", "A new, shorter array"],
          ["Combine into one value", "reduce", "Anything"],
          ["The first match", "find / findIndex", "An item or undefined / an index or -1"],
          ["Is any / every item OK?", "some / every", "A boolean"],
          ["Just side effects", "forEach", "undefined"],
        ],
      },
      { t: "h", text: "Sorting has a trap" },
      {
        t: "p",
        text: "sort() with no argument compares items as strings, so [10, 9, 1] becomes [1, 10, 9]. Pass a compare function. sort also changes the array in place; toSorted() returns a sorted copy.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "[10, 9, 1].sort();                 // [1, 10, 9]\n[10, 9, 1].sort((a, b) => a - b);  // [1, 9, 10]\nconst sorted = prices.toSorted((a, b) => b - a); // copy, largest first",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting the starting value of reduce; on an empty array it then throws.",
          "Using map when you do not use the result: use forEach or for...of.",
          "Changing an array while looping over it.",
          "Comparing arrays with ===: it checks identity, not contents.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does [1, 2, 3].map((n) => n * 10) return?",
        options: ["60", "[10, 20, 30]", "undefined", "[1, 2, 3]"],
        answer: 1,
        why: "map returns a new array with each item transformed.",
      },
      {
        q: "What does [5, 25, 100].sort() produce?",
        options: ["[5, 25, 100]", "[100, 25, 5]", "[25, 5, 100]", "[5, 100, 25]"],
        answer: 1,
        why: "Without a compare function items are compared as strings: \"100\" < \"25\" < \"5\", so the result is [100, 25, 5].",
      },
      {
        q: "Which method returns the first item that matches a test?",
        options: ["filter", "find", "some", "indexOf"],
        answer: 1,
        why: "find returns the first matching item (or undefined). filter returns all matches as an array.",
      },
      {
        q: "What does [1, 2] === [1, 2] evaluate to?",
        options: ["true", "false", "It throws", "undefined"],
        answer: 1,
        why: "Two array literals are two different objects; === compares references.",
      },
    ],
  },

  "js-objects": {
    title: "Objects",
    minutes: 9,
    intro:
      "Objects group named values. They are how JavaScript models almost everything, and understanding that variables hold references to them prevents a whole class of bugs.",
    blocks: [
      { t: "h", text: "Creating and reading" },
      {
        t: "code",
        lang: "javascript",
        text: 'const key = "email";\nconst user = {\n  name: "Ana",\n  age: 31,\n  [key]: "ana@example.com",   // computed key\n};\n\nuser.name;          // "Ana"\nuser["age"];        // 31, bracket form for dynamic keys\nuser.phone;         // undefined, not an error\n"age" in user;      // true\ndelete user.age;',
      },
      { t: "h", text: "Walking over an object" },
      {
        t: "code",
        lang: "javascript",
        text: "for (const [k, v] of Object.entries(user)) {\n  console.log(k, v);\n}\nObject.keys(user);    // [\"name\", \"email\"]\nObject.values(user);",
      },
      { t: "h", text: "References, not copies" },
      {
        t: "p",
        text: "Assigning an object to another variable copies the reference. Both names now point at the same object, so a change through one is visible through the other.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "const a = { n: 1 };\nconst b = a;\nb.n = 2;\na.n;                          // 2\n\nconst shallow = { ...a };     // new object, nested objects still shared\nconst deep = structuredClone(a);  // full copy",
      },
      { t: "h", text: "Methods and this" },
      {
        t: "p",
        text: "A function stored on an object is a method. Inside a regular method, this is the object before the dot at call time. Arrow functions do not have their own this, so do not use them as object methods that need it.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "const counter = {\n  count: 0,\n  inc() {\n    this.count++;\n    return this;    // returning this allows chaining\n  },\n};\ncounter.inc().inc();  // count is 2",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Expecting { ...obj } to copy nested objects too.",
          "Pulling a method off its object (const f = obj.inc) and losing this.",
          "Using an object as a dictionary with user-typed keys like \"__proto__\"; prefer a Map.",
        ],
      },
    ],
    quiz: [
      {
        q: "const a = { x: 1 }; const b = a; b.x = 5; What is a.x?",
        options: ["1", "5", "undefined", "It throws"],
        answer: 1,
        why: "a and b refer to the same object, so the change is visible through both.",
      },
      {
        q: "How do you read a property whose name is held in a variable k?",
        options: ["obj.k", "obj[k]", "obj->k", "obj.get(k)"],
        answer: 1,
        why: "Bracket notation evaluates the expression inside; obj.k looks for a property literally named k.",
      },
      {
        q: "Which copies nested objects as well?",
        options: ["{ ...obj }", "Object.assign({}, obj)", "structuredClone(obj)", "const copy = obj"],
        answer: 2,
        why: "structuredClone makes a deep copy. Spread and Object.assign are shallow.",
      },
      {
        q: "Inside a regular method called as obj.m(), what is this?",
        options: ["The global object", "obj", "The function m", "undefined always"],
        answer: 1,
        why: "For a regular function, this is the object before the dot at call time.",
      },
    ],
  },

  "js-scope-closures": {
    title: "Scope and closures",
    minutes: 10,
    intro:
      "Scope decides which names are visible where. A closure is what you get when a function keeps using variables from the place it was created, even after that place has finished running.",
    blocks: [
      { t: "h", text: "Block scope and the scope chain" },
      {
        t: "p",
        text: "let and const live inside the nearest { } block. When code reads a name, JavaScript looks in the current scope, then the one around it, and so on out to the global scope.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'const level = "global";\nfunction outer() {\n  const level = "outer";\n  function inner() {\n    console.log(level);  // "outer": the nearest one wins\n  }\n  inner();\n}\nif (true) {\n  const hidden = 1;\n}\n// hidden is not visible here',
      },
      { t: "h", text: "A closure remembers" },
      {
        t: "code",
        lang: "javascript",
        text: "function makeCounter() {\n  let count = 0;            // private: nothing outside can touch it\n  return () => ++count;\n}\n\nconst next = makeCounter();\nnext();  // 1\nnext();  // 2\nconst other = makeCounter();\nother(); // 1, its own count",
      },
      {
        t: "p",
        text: "Each call of makeCounter creates a fresh count. The returned arrow keeps a live link to that variable, not a copy of its value.",
      },
      { t: "h", text: "Where closures show up" },
      {
        t: "cards",
        items: [
          { title: "Private state", text: "Counters, caches and ids that only one function can change." },
          { title: "Function factories", text: "makeMultiplier(3) returns a function that triples." },
          { title: "Callbacks", text: "Event handlers and timers that use variables from where they were set up." },
        ],
      },
      { t: "h", text: "The classic loop bug" },
      {
        t: "code",
        lang: "javascript",
        text: "for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));  // 3 3 3\nfor (let i = 0; i < 3; i++) setTimeout(() => console.log(i));  // 0 1 2",
      },
      {
        t: "p",
        text: "var gives one shared i for the whole loop; by the time the timers run it is 3. let creates a new i for each round, so each callback closes over its own.",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Reading a let or const before its line: it is in the 'temporal dead zone' and throws.",
          "Expecting a closure to capture a snapshot. It sees the variable's current value.",
          "Keeping large data alive by accident inside a long-lived closure.",
        ],
      },
    ],
    quiz: [
      {
        q: "const f = makeCounter(); f(); f(); const g = makeCounter(); What does g() return?",
        options: ["1", "2", "3", "0"],
        answer: 0,
        why: "Each call of makeCounter creates a new count variable starting at 0.",
      },
      {
        q: "Why does the var loop with setTimeout print 3 3 3?",
        options: [
          "setTimeout is broken in loops",
          "All callbacks share one i, which is 3 when they run",
          "var copies the final value of i into every callback in advance",
          "The loop runs four times",
        ],
        answer: 1,
        why: "var is function-scoped, so there is a single i, and the timers run after the loop ends.",
      },
      {
        q: "What does a closure keep?",
        options: ["A frozen copy of each variable's value taken at the moment it was created", "A live link to the variables in scope where it was created", "Only global variables", "Nothing once the outer function returns"],
        answer: 1,
        why: "Closures reference the variables themselves, so later changes are visible.",
      },
      {
        q: "What happens if you read a let variable before its declaration line in the same block?",
        options: ["You get undefined", "You get null", "A ReferenceError is thrown", "You get the outer variable"],
        answer: 2,
        why: "let and const are in the temporal dead zone until their declaration runs.",
      },
    ],
  },

  "js-modern-syntax": {
    title: "Destructuring, spread, Map and Set",
    minutes: 9,
    intro:
      "Modern JavaScript has short syntax for unpacking and combining data, plus two collections, Map and Set, that fit many jobs better than plain objects and arrays.",
    blocks: [
      { t: "h", text: "Destructuring" },
      {
        t: "code",
        lang: "javascript",
        text: 'const [first, , third = 0] = [10, 20];   // first 10, third 0 (default)\nconst { name, age: years, role = "guest" } = { name: "Ana", age: 31 };\n\n// In parameters: readable options objects\nfunction connect({ host, port = 443 }) {\n  return `${host}:${port}`;\n}\nconnect({ host: "example.com" });\n\n[a, b] = [b, a];   // swap',
      },
      { t: "h", text: "Spread and rest" },
      {
        t: "code",
        lang: "javascript",
        text: "const merged = [...odds, ...evens];\nconst updated = { ...user, age: 32 };   // later keys win\nconst { password, ...safe } = user;     // everything except password\nMath.max(...numbers);",
      },
      { t: "h", text: "Optional chaining" },
      {
        t: "code",
        lang: "javascript",
        text: 'order?.customer?.address?.city ?? "unknown";\ncallback?.();   // call only if defined',
      },
      { t: "h", text: "Map and Set" },
      {
        t: "table",
        caption: "When to use which",
        head: ["Need", "Use", "Why"],
        rows: [
          ["Unique values", "Set", "add, has and delete are fast; duplicates are ignored"],
          ["Key to value, any key type", "Map", "Keys can be objects; it keeps insertion order and has size"],
          ["A fixed record of fields", "Object", "Simple, works with JSON"],
        ],
      },
      {
        t: "code",
        lang: "javascript",
        text: 'const unique = [...new Set([3, 1, 3, 2])];   // [3, 1, 2]\n\nconst counts = new Map();\nfor (const word of words) {\n  counts.set(word, (counts.get(word) ?? 0) + 1);\n}\ncounts.size;\nfor (const [word, n] of counts) console.log(word, n);',
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Destructuring from undefined throws; give a default: function f({ a } = {}).",
          "Writing map[key] = value on a Map: that sets a property, not an entry. Use set and get.",
          "Expecting a Set of objects to drop objects that only look equal.",
        ],
      },
    ],
    quiz: [
      {
        q: "const { a, ...rest } = { a: 1, b: 2, c: 3 }; What is rest?",
        options: ["{ b: 2, c: 3 }", "[2, 3]", "{ a: 1 }", "undefined"],
        answer: 0,
        why: "The rest pattern collects the remaining properties into a new object.",
      },
      {
        q: "What does [...new Set([1, 1, 2])] give?",
        options: ["[1, 1, 2]", "[1, 2]", "[2]", "{1, 2}"],
        answer: 1,
        why: "A Set keeps one of each value; spreading it back gives an array.",
      },
      {
        q: "What does user?.address?.city evaluate to when user is undefined?",
        options: ["It throws a TypeError", "null", "undefined", '""'],
        answer: 2,
        why: "Optional chaining stops at the first null or undefined and returns undefined.",
      },
      {
        q: "Why choose a Map over an object for counting?",
        options: ["Objects convert every counted word to a number, while a Map keeps it as text", "Keys can be any type and it has size and ordered iteration", "Objects cannot hold numbers", "Maps convert to JSON automatically"],
        answer: 1,
        why: "Map accepts any key type, tracks size, and iterates in insertion order without prototype surprises.",
      },
    ],
  },

  "js-classes": {
    title: "Prototypes and classes",
    minutes: 10,
    intro:
      "Objects in JavaScript inherit from other objects through a prototype chain. The class keyword is a cleaner way to set that chain up, not a different system.",
    blocks: [
      { t: "h", text: "The prototype chain" },
      {
        t: "p",
        text: "When you read a property an object does not have, JavaScript looks at its prototype, then that object's prototype, until it finds the name or reaches null. That is why every array has map: it lives on Array.prototype.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "const animal = { eats: true };\nconst rabbit = Object.create(animal);\nrabbit.jumps = true;\nrabbit.eats;                              // true, found on animal\nObject.getPrototypeOf(rabbit) === animal; // true",
      },
      { t: "h", text: "Class syntax" },
      {
        t: "code",
        lang: "javascript",
        text: 'class Account {\n  #balance = 0;              // private field\n  static count = 0;\n\n  constructor(owner) {\n    this.owner = owner;\n    Account.count++;\n  }\n  deposit(amount) {\n    if (amount <= 0) throw new RangeError("amount must be positive");\n    this.#balance += amount;\n  }\n  get balance() {            // read as acc.balance, no ()\n    return this.#balance;\n  }\n}\n\nconst acc = new Account("Ana");\nacc.deposit(50);\nacc.balance;   // 50',
      },
      { t: "h", text: "Inheritance" },
      {
        t: "code",
        lang: "javascript",
        text: "class Savings extends Account {\n  constructor(owner, rate) {\n    super(owner);          // must run before using this\n    this.rate = rate;\n  }\n  addInterest() {\n    this.deposit(this.balance * this.rate);\n  }\n}\nnew Savings(\"Bo\", 0.02) instanceof Account;  // true",
      },
      {
        t: "cards",
        items: [
          { title: "Methods are shared", text: "Methods live once on the prototype, not copied into every instance." },
          { title: "# is truly private", text: "Code outside the class cannot read #balance at all." },
          { title: "Prefer composition", text: "Deep extends chains get brittle; often an object holding helpers is simpler." },
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Using this in a subclass constructor before calling super().",
          "Passing acc.deposit as a callback: it loses this. Wrap it: (x) => acc.deposit(x).",
          "Calling a class without new: it throws.",
        ],
      },
    ],
    quiz: [
      {
        q: "Where does [1, 2].map come from?",
        options: ["Each array gets its own copy of map when created", "Array.prototype, through the prototype chain", "The global object", "Object.prototype"],
        answer: 1,
        why: "Arrays inherit from Array.prototype, which holds map and the other methods.",
      },
      {
        q: "In a subclass constructor, what must happen before you use this?",
        options: ["Nothing", "Call super(...)", "Call Object.create", "Declare a static field"],
        answer: 1,
        why: "The parent constructor creates the object, so this is not ready until super runs.",
      },
      {
        q: "What does a get balance() accessor let you write?",
        options: ["acc.balance()", "acc.balance", "acc.get('balance')", "Account.balance"],
        answer: 1,
        why: "A getter is read like a property, without parentheses.",
      },
      {
        q: "Can code outside the class read a #private field?",
        options: ["Yes, with obj.#field", "Yes, with obj['#field'], because brackets skip the privacy check", "No, it is a syntax error or undefined from outside", "Only in subclasses"],
        answer: 2,
        why: "Private fields are only accessible inside the class body that declares them.",
      },
    ],
  },

  "js-errors": {
    title: "Errors and debugging",
    minutes: 8,
    intro:
      "Things go wrong: bad input, missing files, network failures. Good code fails loudly in the right place and handles the failures it can actually recover from.",
    blocks: [
      { t: "h", text: "throw and try/catch/finally" },
      {
        t: "code",
        lang: "javascript",
        text: 'function parseAge(text) {\n  const age = Number(text);\n  if (!Number.isInteger(age) || age < 0) {\n    throw new RangeError(`not an age: ${text}`);\n  }\n  return age;\n}\n\ntry {\n  parseAge("abc");\n} catch (err) {\n  console.error(err.name, err.message);   // RangeError not an age: abc\n} finally {\n  console.log("always runs");\n}',
      },
      { t: "h", text: "Your own error types" },
      {
        t: "code",
        lang: "javascript",
        text: 'class ValidationError extends Error {\n  constructor(field, message) {\n    super(message);\n    this.name = "ValidationError";\n    this.field = field;\n  }\n}\n\ntry {\n  save(form);\n} catch (err) {\n  if (err instanceof ValidationError) showFieldError(err.field, err.message);\n  else throw err;   // not ours: let it go up\n}',
      },
      {
        t: "table",
        caption: "Built-in errors you will meet",
        head: ["Error", "Usually means"],
        rows: [
          ["TypeError", "Calling something that is not a function, or reading a property of undefined"],
          ["ReferenceError", "Using a name that does not exist"],
          ["RangeError", "A number outside the allowed range"],
          ["SyntaxError", "Code or JSON that cannot be parsed"],
        ],
      },
      { t: "h", text: "Debugging habits" },
      {
        t: "list",
        items: [
          "Read the stack trace from the top: the first line in your own code is usually where to look.",
          "Put a debugger; statement or a breakpoint in the browser or Node inspector instead of guessing.",
          "console.table(rows) shows arrays of objects clearly.",
          "Reproduce with the smallest input that still fails.",
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Empty catch blocks that hide errors.",
          "Throwing strings: throw new Error(...) keeps a stack trace.",
          "Wrapping huge blocks in one try, so you cannot tell what failed.",
        ],
      },
    ],
    quiz: [
      {
        q: "When does a finally block run?",
        options: ["Only on success", "Only after an error", "Always, after try and any catch", "Never if there is a return"],
        answer: 2,
        why: "finally runs whether the try succeeded, threw, or returned.",
      },
      {
        q: "undefined.length throws which error?",
        options: ["ReferenceError", "TypeError", "RangeError", "SyntaxError"],
        answer: 1,
        why: "Reading a property of undefined is a TypeError.",
      },
      {
        q: "Why prefer throw new Error('x') over throw 'x'?",
        options: ["Strings cannot be thrown", "An Error records a stack trace and a name", "It is faster", "A catch block cannot receive a plain string value"],
        answer: 1,
        why: "Error objects carry a stack trace, which tells you where the failure came from.",
      },
      {
        q: "In a catch block, what should you do with an error you cannot handle?",
        options: ["Ignore it", "Log it and continue", "Rethrow it", "Convert it to a string"],
        answer: 2,
        why: "Rethrowing lets code higher up, which may know what to do, deal with it.",
      },
    ],
  },

  "js-async-basics": {
    title: "Callbacks, the event loop and promises",
    minutes: 11,
    intro:
      "JavaScript runs one piece of code at a time, yet it handles timers, clicks and network calls without freezing. The event loop and promises are how.",
    blocks: [
      { t: "h", text: "One thread, a queue of work" },
      {
        t: "p",
        text: "Your code runs to completion on the call stack. Slow work, such as a timer or a network request, is handed to the environment, and when it finishes a callback is queued. The event loop runs queued callbacks only when the stack is empty.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");\n// A D C B',
      },
      {
        t: "p",
        text: "Promise callbacks go in the microtask queue, which empties before the next timer callback. That is why C prints before B even though the timer delay is 0.",
      },
      { t: "h", text: "Promises" },
      {
        t: "p",
        text: "A promise stands for a value that will arrive later. It is pending, then either fulfilled with a value or rejected with an error, and never changes after that.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));\n\nloadUser(7)\n  .then((user) => loadOrders(user.id))   // return a promise to chain\n  .then((orders) => console.log(orders.length))\n  .catch((err) => console.error(err))   // catches any step above\n  .finally(() => hideSpinner());",
      },
      {
        t: "cards",
        items: [
          { title: "Return inside then", text: "Whatever you return becomes the next step's value; a returned promise is waited for." },
          { title: "One catch at the end", text: "A rejection skips the following thens until a catch." },
          { title: "Callbacks still exist", text: "Older APIs take (err, result) callbacks; wrap them in a promise once." },
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting to return inside then, so the next step runs too early with undefined.",
          "A long synchronous loop: nothing else, not even clicks, runs until it ends.",
          "Leaving a promise without a catch: the error becomes an unhandled rejection.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does this print? console.log(1); setTimeout(() => console.log(2)); Promise.resolve().then(() => console.log(3)); console.log(4);",
        options: ["1 2 3 4", "1 4 2 3", "1 4 3 2", "1 3 4 2"],
        answer: 2,
        why: "Synchronous code first (1, 4), then microtasks (3), then timers (2).",
      },
      {
        q: "Once a promise is fulfilled, can it later be rejected?",
        options: ["Yes", "No, it is settled for good", "Yes, if reject() is called later", "Only in Node"],
        answer: 1,
        why: "A promise settles once; later calls to resolve or reject are ignored.",
      },
      {
        q: "In p.then(a).then(b).catch(c), if a throws, what runs next?",
        options: ["b", "c", "Nothing", "a again"],
        answer: 1,
        why: "A rejection skips the remaining then handlers until it reaches a catch.",
      },
      {
        q: "What does a then callback receive if the previous then returned nothing?",
        options: ["The original value", "undefined", "null", "An error"],
        answer: 1,
        why: "No return statement means the next step's value is undefined.",
      },
    ],
  },

  "js-async-await": {
    title: "async and await",
    minutes: 9,
    intro:
      "async and await let you write promise code that reads top to bottom like ordinary code, with try/catch for errors. Underneath it is still promises.",
    blocks: [
      { t: "h", text: "The basics" },
      {
        t: "code",
        lang: "javascript",
        text: "async function showOrders(userId) {\n  try {\n    const user = await loadUser(userId);      // pauses this function only\n    const orders = await loadOrders(user.id);\n    return orders.length;                     // the promise resolves to this\n  } catch (err) {\n    console.error(\"could not load\", err);\n    return 0;\n  }\n}\n\nshowOrders(7).then((n) => console.log(n));",
      },
      {
        t: "list",
        items: [
          "An async function always returns a promise.",
          "await pauses that function until the promise settles; the rest of the program keeps running.",
          "A rejected promise makes await throw, so try/catch works.",
        ],
      },
      { t: "h", text: "Sequential or parallel?" },
      {
        t: "p",
        text: "Two awaits in a row run one after the other. If the jobs do not depend on each other, start both and wait for both.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "// slow: about 2 seconds if each takes 1\nconst a = await fetchA();\nconst b = await fetchB();\n\n// fast: about 1 second\nconst [a2, b2] = await Promise.all([fetchA(), fetchB()]);",
      },
      {
        t: "table",
        caption: "Combining promises",
        head: ["Method", "Settles when", "On failure"],
        rows: [
          ["Promise.all", "All fulfil", "Rejects at the first rejection"],
          ["Promise.allSettled", "All settle", "Never rejects; gives a status for each"],
          ["Promise.race", "The first settles", "Follows whichever came first"],
          ["Promise.any", "The first fulfils", "Rejects only if all reject"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting await: you get a pending promise, not the value.",
          "await inside forEach: forEach does not wait. Use for...of or Promise.all with map.",
          "Awaiting independent jobs one by one when they could run together.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does an async function return?",
        options: ["Whatever its return statement says", "Always a promise", "undefined", "A generator"],
        answer: 1,
        why: "The returned value is wrapped in a promise; a thrown error becomes a rejection.",
      },
      {
        q: "const x = fetchUser(); (no await) What is x?",
        options: ["The user", "A promise", "undefined", "An error"],
        answer: 1,
        why: "Without await you hold the promise itself.",
      },
      {
        q: "You need three independent results and want them as fast as possible. Which do you use?",
        options: ["Three awaits in a row", "Promise.all", "setTimeout", "A while loop"],
        answer: 1,
        why: "Promise.all starts waiting on all of them together.",
      },
      {
        q: "Which combinator never rejects?",
        options: ["Promise.all", "Promise.race", "Promise.allSettled", "Promise.any"],
        answer: 2,
        why: "allSettled always fulfils with an array of { status, value | reason } objects.",
      },
    ],
  },

  "js-modules": {
    title: "Modules",
    minutes: 8,
    intro:
      "Modules split a program into files with clear boundaries. Each file decides what to share with export and what it needs with import.",
    blocks: [
      { t: "h", text: "Named and default exports" },
      {
        t: "code",
        lang: "javascript",
        text: '// math.js\nexport const PI = 3.14159;\nexport function area(r) {\n  return PI * r * r;\n}\nexport default function circumference(r) {\n  return 2 * PI * r;\n}\n\n// app.js\nimport circumference, { area, PI as pi } from "./math.js";\nimport * as math from "./math.js";',
      },
      {
        t: "cards",
        items: [
          { title: "Named", text: "Imported by exact name in braces. Easy to search for and refactor." },
          { title: "Default", text: "One per file, imported under any name you like." },
          { title: "Namespace", text: "import * as m collects every named export on one object." },
        ],
      },
      { t: "h", text: "What makes a module different" },
      {
        t: "list",
        items: [
          "Each module has its own scope; top-level names are not global.",
          "Modules run in strict mode automatically.",
          "A module runs once, however many files import it; they share the same instance.",
          "Top-level await is allowed.",
          "Imports are live bindings: if the exporter changes a let, importers see the change.",
        ],
      },
      { t: "h", text: "Loading on demand" },
      {
        t: "code",
        lang: "javascript",
        text: 'button.addEventListener("click", async () => {\n  const { openEditor } = await import("./editor.js");  // loaded only when needed\n  openEditor();\n});',
      },
      { t: "h", text: "In the browser and in Node" },
      {
        t: "p",
        text: "Browsers load modules with <script type=\"module\" src=\"app.js\">. Node treats .mjs files, or .js files in a package with \"type\": \"module\", as modules. Older Node code uses require and module.exports (CommonJS), which you will still meet.",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Leaving off the file extension in browser or Node ESM imports.",
          "Opening an HTML page with modules from file://; serve it over http instead.",
          "Circular imports that read a value before the other module has set it.",
        ],
      },
    ],
    quiz: [
      {
        q: "How many default exports can one module have?",
        options: ["None", "One", "Two", "Any number"],
        answer: 1,
        why: "A module has at most one default export, and any number of named ones.",
      },
      {
        q: "Two files import the same module. How many times does its top-level code run?",
        options: ["Once", "Twice", "Once per import line", "Never until called"],
        answer: 0,
        why: "Modules are evaluated once and the instance is shared.",
      },
      {
        q: "Which loads a module only when the code reaches that point?",
        options: ['import x from "./x.js"', 'await import("./x.js")', 'require("./x.js") at the top', '<link rel="module">'],
        answer: 1,
        why: "Dynamic import() returns a promise and loads the file on demand.",
      },
      {
        q: "Are top-level variables in a module global?",
        options: ["Yes", "No, they are scoped to the module", "Only const ones", "Yes, but only when loaded by a browser"],
        answer: 1,
        why: "Each module has its own scope; share things with export.",
      },
    ],
  },

  "js-dom": {
    title: "The DOM",
    minutes: 9,
    intro:
      "The DOM is the browser's live tree of the page. JavaScript reads and changes it to update what the user sees without reloading.",
    blocks: [
      { t: "h", text: "Finding elements" },
      {
        t: "code",
        lang: "javascript",
        text: 'const title = document.querySelector("h1");            // first match or null\nconst items = document.querySelectorAll(".todo li");   // static NodeList\nconst form = document.getElementById("signup");\nconst row = button.closest("tr");                     // nearest ancestor match',
      },
      { t: "h", text: "Changing content and look" },
      {
        t: "code",
        lang: "javascript",
        text: 'title.textContent = "Welcome back";     // safe: treated as text\ncard.classList.add("selected");\ncard.classList.toggle("open");\nlink.setAttribute("href", "/help");\ninput.value = "";                       // form state is a property\ncard.dataset.id;                        // reads data-id="..."\nbox.style.display = "none";',
      },
      { t: "h", text: "Building elements" },
      {
        t: "code",
        lang: "javascript",
        text: 'function renderTodos(list, todos) {\n  const frag = document.createDocumentFragment();\n  for (const todo of todos) {\n    const li = document.createElement("li");\n    li.textContent = todo.text;\n    li.classList.toggle("done", todo.done);\n    frag.append(li);\n  }\n  list.replaceChildren(frag);   // one update to the page\n}',
      },
      {
        t: "cards",
        items: [
          { title: "textContent over innerHTML", text: "innerHTML with user text lets attackers inject script (XSS)." },
          { title: "Classes over inline styles", text: "Keep looks in CSS; toggle a class from JS." },
          { title: "Batch changes", text: "Build off-page in a fragment, then insert once." },
        ],
      },
      { t: "h", text: "When the DOM is ready" },
      {
        t: "p",
        text: "A script can only find elements that already exist. Put scripts at the end of body, use defer, or use type=\"module\" (deferred by default).",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Not checking for null from querySelector when the element may be missing.",
          "Setting innerHTML with text the user typed.",
          "Expecting querySelectorAll to have every array method; use Array.from or a for...of loop if needed.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does document.querySelector return when nothing matches?",
        options: ["undefined", "An empty list", "null", "It throws"],
        answer: 2,
        why: "querySelector returns the first match or null.",
      },
      {
        q: "Why prefer textContent to innerHTML for user-supplied text?",
        options: ["It is shorter", "It never parses the text as HTML, so no script injection", "innerHTML is deprecated", "innerHTML cannot display text that contains spaces or accented letters"],
        answer: 1,
        why: "textContent inserts plain text; innerHTML parses markup, which can run attacker code.",
      },
      {
        q: "How do you read the attribute data-user-id on element el?",
        options: ["el.data.userId", "el.dataset.userId", "el.userId", "el.attributes.userId"],
        answer: 1,
        why: "data-* attributes appear on dataset in camelCase.",
      },
      {
        q: "Which finds the nearest ancestor matching a selector?",
        options: ["parentNode", "closest", "querySelector", "matches"],
        answer: 1,
        why: "el.closest(sel) walks up from el itself and returns the first match.",
      },
    ],
  },

  "js-events": {
    title: "Events",
    minutes: 9,
    intro:
      "Clicks, key presses and form submits arrive as events. You listen for them, read the event object, and decide whether the browser's default action should happen.",
    blocks: [
      { t: "h", text: "Listening" },
      {
        t: "code",
        lang: "javascript",
        text: 'const onClick = (event) => {\n  console.log(event.type, event.target);\n};\nbutton.addEventListener("click", onClick);\nbutton.removeEventListener("click", onClick);   // needs the same function\n\ninput.addEventListener("keydown", (e) => {\n  if (e.key === "Enter") submit();\n});',
      },
      { t: "h", text: "Bubbling" },
      {
        t: "p",
        text: "An event starts at the element that was clicked (event.target) and bubbles up through every ancestor, firing their listeners too. event.currentTarget is the element whose listener is running now.",
      },
      { t: "h", text: "Delegation: one listener for many children" },
      {
        t: "code",
        lang: "javascript",
        text: 'list.addEventListener("click", (e) => {\n  const button = e.target.closest("button.delete");\n  if (!button || !list.contains(button)) return;\n  button.closest("li").remove();\n});',
      },
      {
        t: "p",
        text: "Delegation also works for items added later, since the listener lives on the parent.",
      },
      { t: "h", text: "Default actions" },
      {
        t: "code",
        lang: "javascript",
        text: 'form.addEventListener("submit", async (e) => {\n  e.preventDefault();               // stop the page reload\n  const data = new FormData(form);\n  await save(Object.fromEntries(data));\n});',
      },
      {
        t: "table",
        caption: "Two methods people mix up",
        head: ["Method", "Effect"],
        rows: [
          ["preventDefault()", "Cancels the browser's own action: following a link, submitting a form"],
          ["stopPropagation()", "Stops the event bubbling to ancestors; use rarely"],
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Passing an inline arrow to addEventListener and then trying to remove it.",
          "Using e.target when you meant e.currentTarget, and getting a child span.",
          "Adding a listener to every row instead of delegating from the table.",
        ],
      },
    ],
    quiz: [
      {
        q: "A click on a <span> inside a <button> with a click listener. What is e.target in that listener?",
        options: ["The button", "The span", "document", "window"],
        answer: 1,
        why: "target is where the event started; currentTarget is the button.",
      },
      {
        q: "Which stops a form submit from reloading the page?",
        options: ["e.stopPropagation()", "e.preventDefault()", "return true", "form.reset()"],
        answer: 1,
        why: "preventDefault cancels the browser's default action for the event.",
      },
      {
        q: "Why does event delegation work for items added later?",
        options: ["The browser copies the parent's listeners onto each new child element", "The listener is on the parent, and events bubble up to it", "New items inherit listeners", "It does not"],
        answer: 1,
        why: "Bubbling brings the event to the parent, whatever child it started on.",
      },
      {
        q: "Why might removeEventListener fail to remove a handler?",
        options: ["Listeners added to elements can only be removed once the element is deleted", "It was given a different function object than addEventListener", "Handlers cannot be removed", "It must be called twice"],
        answer: 1,
        why: "Removal matches by function reference; a new arrow is a new function.",
      },
    ],
  },

  "js-fetch": {
    title: "Fetch and JSON",
    minutes: 9,
    intro:
      "Most apps talk to a server. fetch sends HTTP requests and returns promises; JSON is the format the data usually travels in.",
    blocks: [
      { t: "h", text: "JSON" },
      {
        t: "code",
        lang: "javascript",
        text: 'const text = JSON.stringify({ id: 1, tags: ["a"] });  // \'{"id":1,"tags":["a"]}\'\nconst back = JSON.parse(text);\nJSON.stringify(data, null, 2);   // pretty-printed\n// Functions and undefined are dropped; Dates become strings.',
      },
      { t: "h", text: "A GET request" },
      {
        t: "code",
        lang: "javascript",
        text: 'async function getUser(id) {\n  const res = await fetch(`/api/users/${id}`);\n  if (!res.ok) {\n    throw new Error(`HTTP ${res.status}`);   // fetch does not reject on 404 or 500\n  }\n  return res.json();\n}',
      },
      { t: "h", text: "Sending data" },
      {
        t: "code",
        lang: "javascript",
        text: 'const res = await fetch("/api/notes", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({ text: "Buy milk" }),\n});',
      },
      {
        t: "cards",
        items: [
          { title: "Network errors reject", text: "No connection or a blocked request rejects the promise." },
          { title: "HTTP errors resolve", text: "A 404 or 500 still resolves; check res.ok or res.status." },
          { title: "Body read once", text: "res.json() or res.text() can only be called once per response." },
        ],
      },
      { t: "h", text: "Timeouts and cancelling" },
      {
        t: "code",
        lang: "javascript",
        text: 'const res = await fetch(url, { signal: AbortSignal.timeout(5000) });\n\nconst ctrl = new AbortController();\nfetch(url, { signal: ctrl.signal });\nctrl.abort();   // for example when the user types again',
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Assuming a resolved fetch means success; always check res.ok.",
          "Forgetting the Content-Type header when sending JSON.",
          "Forgetting that res.json() also returns a promise and needs await.",
          "Calling an API on another origin and being surprised by CORS: the server must allow it.",
        ],
      },
    ],
    quiz: [
      {
        q: "The server answers 404. What does fetch's promise do?",
        options: ["Rejects", "Resolves with res.ok false", "Rejects with an HTTP error object", "Never settles"],
        answer: 1,
        why: "fetch only rejects for network failures; HTTP error statuses resolve normally.",
      },
      {
        q: 'What does JSON.stringify({ a: undefined, b: 1 }) produce?',
        options: ['\'{"a":undefined,"b":1}\'', '\'{"a":null,"b":1}\'', '\'{"b":1}\'', "It throws"],
        answer: 2,
        why: "Properties whose value is undefined are left out of JSON.",
      },
      {
        q: "What does res.json() return?",
        options: ["The parsed object, ready to use at once", "A promise of the parsed object", "A string", "A Response"],
        answer: 1,
        why: "Reading the body is asynchronous, so it returns a promise.",
      },
      {
        q: "Which lets you cancel a fetch in flight?",
        options: ["clearTimeout", "AbortController", "res.close()", "Promise.race alone"],
        answer: 1,
        why: "Pass controller.signal to fetch and call controller.abort().",
      },
    ],
  },

  "js-testing": {
    title: "Testing",
    minutes: 9,
    intro:
      "Automated tests check that code does what you meant, and keep checking every time you change it. Vitest and Jest share almost the same API.",
    blocks: [
      { t: "h", text: "A first test" },
      {
        t: "code",
        lang: "javascript",
        text: '// price.js\nexport function total(items, discount = 0) {\n  const sum = items.reduce((s, it) => s + it.price * it.qty, 0);\n  return Math.round(sum * (1 - discount) * 100) / 100;\n}\n\n// price.test.js\nimport { describe, it, expect } from "vitest";\nimport { total } from "./price.js";\n\ndescribe("total", () => {\n  it("adds price times quantity", () => {\n    expect(total([{ price: 2, qty: 3 }, { price: 1.5, qty: 2 }])).toBe(9);\n  });\n  it("is 0 for an empty cart", () => {\n    expect(total([])).toBe(0);\n  });\n  it("applies a discount", () => {\n    expect(total([{ price: 10, qty: 1 }], 0.25)).toBe(7.5);\n  });\n});',
      },
      {
        t: "table",
        caption: "Matchers you will use most",
        head: ["Matcher", "Checks"],
        rows: [
          ["toBe(x)", "Same value with Object.is: numbers, strings, same reference"],
          ["toEqual(obj)", "Same contents, deeply"],
          ["toThrow(/msg/)", "The function throws (pass a function, not its result)"],
          ["toHaveBeenCalledWith(...)", "A mock was called with these arguments"],
          ["resolves / rejects", "What a promise settles with"],
        ],
      },
      { t: "h", text: "Async tests and mocks" },
      {
        t: "code",
        lang: "javascript",
        text: 'import { vi } from "vitest";\n\nit("loads a user", async () => {\n  const fetchUser = vi.fn().mockResolvedValue({ id: 1, name: "Ana" });\n  const name = await greetingFor(1, fetchUser);\n  expect(name).toBe("Hello, Ana");\n  expect(fetchUser).toHaveBeenCalledWith(1);\n});\n\nit("rejects bad input", async () => {\n  await expect(loadUser(-1)).rejects.toThrow("bad id");\n});',
      },
      { t: "h", text: "What makes a good test" },
      {
        t: "list",
        items: [
          "One behaviour per test, named as a sentence.",
          "Arrange, act, assert: set up, call once, check.",
          "Cover edge cases: empty, zero, one, many, invalid.",
          "Test behaviour through the public API, not private details.",
          "Pass dependencies in (like fetchUser above) so they are easy to replace.",
        ],
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Using toBe on objects or arrays; use toEqual.",
          "Writing expect(fn()).toThrow() instead of expect(() => fn()).toThrow().",
          "Forgetting to await an async assertion, so the test passes before it checks.",
        ],
      },
    ],
    quiz: [
      {
        q: "expect([1, 2]).toBe([1, 2]) — does it pass?",
        options: ["Yes", "No, toBe checks identity; use toEqual", "Only in Jest", "Yes, because toBe compares arrays item by item"],
        answer: 1,
        why: "Two array literals are different objects; toEqual compares contents.",
      },
      {
        q: "How do you test that parse('x') throws?",
        options: ["expect(parse('x')).toThrow()", "expect(() => parse('x')).toThrow()", "expect.throws(parse)", "try { parse('x') } finally {}"],
        answer: 1,
        why: "expect needs a function to call so it can catch the error itself.",
      },
      {
        q: "What does vi.fn() (or jest.fn()) give you?",
        options: ["A wrapper that sends the real network call and times it", "A mock function that records its calls", "A test suite", "A timer"],
        answer: 1,
        why: "Mock functions record calls and arguments and can return set values.",
      },
      {
        q: "An async test forgets to await expect(p).rejects... What can happen?",
        options: ["The runner always marks it as failed with a timeout", "It can pass without the check running", "It runs twice", "Nothing different"],
        answer: 1,
        why: "Without await the test finishes before the assertion settles.",
      },
    ],
  },
};
