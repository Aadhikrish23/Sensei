import type { Lesson } from "../lesson.types.js";

// One lesson and quiz per group of the Python course, written for Sensei.

export const PYTHON_LESSONS: Record<string, Lesson> = {
  "py-basics": {
    title: "Values, names and types",
    minutes: 8,
    intro:
      "Every Python program moves values around: numbers, text, True and False, and None. A variable is only a name stuck on a value, not a box that holds it.",
    blocks: [
      { t: "h", text: "Names point at values" },
      {
        t: "p",
        text: "Writing x = 5 makes the name x refer to the value 5. Writing y = x makes y refer to the same value. Rebinding x later does not change y. You never declare a type: the value carries its type, and type(x) tells you what it is.",
      },
      {
        t: "code",
        lang: "python",
        text: "count = 3            # int\nprice = 2.5          # float\nname = \"Ada\"         # str\nready = True         # bool\nnothing = None       # the 'no value' value\n\nprint(type(price))   # <class 'float'>\ntotal = count * price\nprint(f\"{name} pays {total:.2f}\")  # Ada pays 7.50",
      },
      { t: "h", text: "The core types" },
      {
        t: "table",
        caption: "Built-in scalar types",
        head: ["Type", "Example", "Note"],
        rows: [
          ["int", "42, -7, 10**20", "Whole numbers, as large as you like"],
          ["float", "3.14, 1e-3", "Numbers with a decimal point. Stored approximately, so 0.1 + 0.2 is not exactly 0.3"],
          ["str", "\"hi\", 'hi'", "Text: characters in order. It cannot be changed in place, only replaced ('immutable')"],
          ["bool", "True, False", "Yes or no. In sums, True counts as 1 and False as 0"],
          ["NoneType", "None", "Used for 'missing' or 'no result'"],
        ],
      },
      { t: "h", text: "Operators worth knowing" },
      {
        t: "list",
        items: [
          "/ always gives a float; // floors to a whole number; % gives the remainder.",
          "** raises to a power: 2 ** 10 is 1024.",
          "== asks whether two values are equal; is asks whether two names point at the very same object. Use is only with None.",
          "and, or and not accept any value, not only True and False. 0, empty text, empty lists and None count as false ('falsy'); everything else counts as true ('truthy').",
        ],
      },
      { t: "h", text: "Strings in brief" },
      {
        t: "code",
        lang: "python",
        text: "word = \"python\"\nprint(word[0], word[-1])   # p n\nprint(word[1:4])           # yth\nprint(word.upper())        # PYTHON\nprint(len(word))           # 6\n# word[0] = \"P\" fails: strings cannot be changed in place",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Adding a str and an int: \"age \" + 3 is a TypeError. Use an f-string or str(3).",
          "Expecting input() to return a number: it always returns a str.",
          "Comparing floats with ==. Use math.isclose for computed values.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does 7 // 2 evaluate to?",
        options: ["3.5", "3", "4", "1"],
        answer: 1,
        why: "// is floor division, so it drops the fractional part and returns the int 3.",
      },
      {
        q: "Which value is truthy?",
        options: ["0", "\"\"", "[]", "\"0\""],
        answer: 3,
        why: "\"0\" is a non-empty string, so it is truthy. The others are zero or empty.",
      },
      {
        q: "After a = 1; b = a; a = 2, what is b?",
        options: ["1", "2", "None", "An error"],
        answer: 0,
        why: "b was bound to the value 1. Rebinding a to 2 does not move b.",
      },
      {
        q: "What is the right way to test whether x is None?",
        options: ["x == None", "x is None", "x.isNone()", "type(x) == None"],
        answer: 1,
        why: "None is a single object, so an identity check with is is the idiomatic and safe test.",
      },
    ],
  },

  "py-control": {
    title: "Control flow",
    minutes: 8,
    intro:
      "Programs branch with if and repeat with for and while. Python marks blocks by indentation, so the layout of the code is part of its meaning.",
    blocks: [
      { t: "h", text: "Branching" },
      {
        t: "code",
        lang: "python",
        text: "def grade(score):\n    if score >= 90:\n        return \"A\"\n    elif score >= 75:\n        return \"B\"\n    else:\n        return \"C\"\n\nlabel = \"even\" if n % 2 == 0 else \"odd\"   # conditional expression",
      },
      { t: "h", text: "for walks over anything iterable" },
      {
        t: "p",
        text: "A for loop does not count by itself; it asks an object for its items one by one. Lists, strings, dicts, files and ranges all work. range(start, stop, step) produces numbers up to but not including stop.",
      },
      {
        t: "code",
        lang: "python",
        text: "for i in range(3):\n    print(i)                      # 0 1 2\n\nfor i, fruit in enumerate([\"fig\", \"kiwi\"]):\n    print(i, fruit)               # 0 fig / 1 kiwi\n\nfor name, age in zip([\"Al\", \"Bo\"], [30, 41]):\n    print(name, age)",
      },
      { t: "h", text: "while, break and continue" },
      {
        t: "list",
        items: [
          "while repeats as long as its condition is truthy; make sure something changes the condition.",
          "break leaves the nearest loop at once.",
          "continue skips to the next round.",
          "A loop's else block runs only when the loop ended without break, handy for searches.",
        ],
      },
      { t: "h", text: "match for structured choices" },
      {
        t: "code",
        lang: "python",
        text: "def describe(command):\n    match command.split():\n        case [\"go\", direction]:\n            return f\"moving {direction}\"\n        case [\"quit\"]:\n            return \"bye\"\n        case _:\n            return \"unknown\"",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Mixing tabs and spaces: use four spaces everywhere.",
          "Writing for i in range(len(items)) when you only need the items; use enumerate when you need both.",
          "Changing a list while looping over it. Loop over a copy or build a new list.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does list(range(2, 8, 2)) give?",
        options: ["[2, 4, 6, 8]", "[2, 4, 6]", "[2, 3, 4, 5, 6, 7]", "[4, 6, 8]"],
        answer: 1,
        why: "range stops before 8, stepping by 2 from 2: 2, 4, 6.",
      },
      {
        q: "When does the else block of a for loop run?",
        options: [
          "Only when the loop was stopped early by a break statement",
          "When the iterable was empty only",
          "When the loop finished without hitting break",
          "Never; it is a syntax error",
        ],
        answer: 2,
        why: "for/else runs the else part when the loop was not stopped by break, including when the iterable was empty.",
      },
      {
        q: "Which tool gives you both the index and the item in a loop?",
        options: ["zip", "enumerate", "range", "iter"],
        answer: 1,
        why: "enumerate yields (index, item) pairs.",
      },
      {
        q: "In a match statement, what does case _: do?",
        options: [
          "Matches only None",
          "Matches anything not matched earlier",
          "Matches an empty sequence",
          "Binds the value to a variable named _ and fails",
        ],
        answer: 1,
        why: "_ is the wildcard pattern: it always matches and binds nothing.",
      },
    ],
  },

  "py-functions": {
    title: "Functions",
    minutes: 9,
    intro:
      "A function packages a piece of work behind a name and a list of parameters. Good functions do one thing, take what they need as arguments and return a result instead of printing it.",
    blocks: [
      { t: "h", text: "Defining and calling" },
      {
        t: "code",
        lang: "python",
        text: "def area(width, height=1):\n    \"\"\"Return the area of a rectangle.\"\"\"\n    return width * height\n\narea(3, 4)              # positional: 12\narea(height=2, width=5) # keyword: 10\narea(7)                 # uses the default: 7",
      },
      { t: "h", text: "Kinds of parameters" },
      {
        t: "cards",
        items: [
          { title: "Positional or keyword", text: "The normal kind: def f(a, b)." },
          { title: "Defaults", text: "def f(a, b=0). Defaults are evaluated once, when def runs." },
          { title: "*args", text: "Collects extra positional arguments into a tuple." },
          { title: "**kwargs", text: "Collects extra keyword arguments into a dict." },
          { title: "Keyword-only", text: "Parameters after a bare * must be named: def f(a, *, strict=False)." },
        ],
      },
      { t: "h", text: "The mutable default trap" },
      {
        t: "code",
        lang: "python",
        text: "def add_item(item, bucket=[]):    # one list shared by every call!\n    bucket.append(item)\n    return bucket\n\ndef add_item_fixed(item, bucket=None):\n    if bucket is None:\n        bucket = []\n    bucket.append(item)\n    return bucket",
      },
      { t: "h", text: "Scope" },
      {
        t: "p",
        text: "Names assigned inside a function are local to it. Python looks names up in this order: local, enclosing function, module (global), built-ins. To assign to an outer name you must say nonlocal or global, which is usually a sign to return a value instead.",
      },
      { t: "h", text: "Functions are values" },
      {
        t: "code",
        lang: "python",
        text: "words = [\"pear\", \"fig\", \"banana\"]\nprint(sorted(words, key=len))          # ['fig', 'pear', 'banana']\nprint(sorted(words, key=lambda w: w[-1]))\n\ndef apply_twice(f, x):\n    return f(f(x))\n\nprint(apply_twice(lambda n: n * 3, 2)) # 18",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting return: the function then returns None.",
          "Using a list or dict as a default value.",
          "Long lambdas: if it needs a name or two lines, write a def.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does a function return if it has no return statement?",
        options: ["0", "None", "An empty string", "It raises an error"],
        answer: 1,
        why: "Falling off the end of a function returns None.",
      },
      {
        q: "Why is def f(x, seen=[]) risky?",
        options: [
          "Lists cannot be defaults",
          "The same list object is reused across calls",
          "The default list is copied on every call, wasting memory",
          "It is slower than None",
        ],
        answer: 1,
        why: "Defaults are evaluated once at definition time, so every call shares and mutates one list.",
      },
      {
        q: "Inside def f(*args, **kwargs), what type is kwargs?",
        options: ["list", "tuple", "dict", "set"],
        answer: 2,
        why: "**kwargs gathers extra keyword arguments into a dict of name to value.",
      },
      {
        q: "Given def f(a, *, b), which call is valid?",
        options: ["f(1, 2)", "f(1, b=2)", "f(a=1, 2)", "f()"],
        answer: 1,
        why: "b comes after the bare *, so it can only be passed by keyword.",
      },
    ],
  },

  "py-collections": {
    title: "Lists, tuples, dicts and sets",
    minutes: 10,
    intro:
      "Four built-in containers cover most needs. Choosing the right one makes code shorter and faster: order and duplicates, fixed records, lookup by key, or membership.",
    blocks: [
      { t: "h", text: "Pick the container" },
      {
        t: "table",
        caption: "The four built-ins",
        head: ["Type", "Literal", "Ordered", "Mutable", "Good for"],
        rows: [
          ["list", "[1, 2]", "yes", "yes", "A sequence you add to and reorder"],
          ["tuple", "(1, 2)", "yes", "no", "A fixed record; usable as a dict key"],
          ["dict", "{\"a\": 1}", "insertion order", "yes", "Lookup by key"],
          ["set", "{1, 2}", "no", "yes", "Membership and removing duplicates"],
        ],
      },
      { t: "h", text: "Lists" },
      {
        t: "code",
        lang: "python",
        text: "nums = [5, 3, 8]\nnums.append(1)        # [5, 3, 8, 1]\nnums.sort()           # in place: [1, 3, 5, 8]\nlast = nums.pop()     # 8\nprint(nums[::-1])     # reversed copy: [5, 3, 1]\nprint(sorted(nums, reverse=True))  # new list",
      },
      { t: "h", text: "Dicts" },
      {
        t: "code",
        lang: "python",
        text: "stock = {\"apple\": 4}\nstock[\"pear\"] = 2\nprint(stock.get(\"plum\", 0))   # 0, no KeyError\nfor fruit, qty in stock.items():\n    print(fruit, qty)\n\nfrom collections import Counter\nprint(Counter(\"banana\").most_common(1))  # [('a', 3)]",
      },
      { t: "h", text: "Sets and tuples" },
      {
        t: "code",
        lang: "python",
        text: "a = {1, 2, 3}\nb = {2, 3, 4}\nprint(a & b, a | b, a - b)   # {2, 3} {1, 2, 3, 4} {1}\n\npoint = (3, 4)\nx, y = point                 # unpacking\nfirst, *rest = [1, 2, 3]     # rest == [2, 3]",
      },
      { t: "h", text: "Copies and aliases" },
      {
        t: "p",
        text: "b = a does not copy a list; both names refer to the same object. Use a.copy() or list(a) for a shallow copy, and copy.deepcopy when the list holds other mutable containers.",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Writing {} for an empty set: that is an empty dict. Use set().",
          "Testing membership in a big list inside a loop; convert it to a set first.",
          "Expecting nums.sort() to return the list: it returns None.",
          "Using a list as a dict key; use a tuple.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does {} create?",
        options: ["An empty set", "An empty dict", "An empty tuple", "A syntax error"],
        answer: 1,
        why: "Braces with nothing in them make an empty dict; set() makes an empty set.",
      },
      {
        q: "Which type can be a dict key?",
        options: ["list", "dict", "tuple of ints", "set"],
        answer: 2,
        why: "Keys must be hashable. A tuple of immutable values is hashable; lists, dicts and sets are not.",
      },
      {
        q: "What does d.get(\"k\", 0) do when \"k\" is missing?",
        options: ["Raises KeyError", "Returns None", "Returns 0", "Inserts k with 0"],
        answer: 2,
        why: "get returns the default you pass when the key is absent, without changing the dict.",
      },
      {
        q: "After a = [1]; b = a; b.append(2), what is a?",
        options: ["[1]", "[1, 2]", "[2]", "An error"],
        answer: 1,
        why: "a and b name the same list, so appending through b changes what a sees.",
      },
    ],
  },

  "py-comprehensions": {
    title: "Comprehensions and functional tools",
    minutes: 7,
    intro:
      "A comprehension builds a new list, dict or set from an existing iterable in one readable expression. It replaces the common pattern of an empty container plus a loop plus append.",
    blocks: [
      { t: "h", text: "From loop to comprehension" },
      {
        t: "code",
        lang: "python",
        text: "squares = []\nfor n in range(6):\n    if n % 2 == 0:\n        squares.append(n * n)\n\n# the same thing\nsquares = [n * n for n in range(6) if n % 2 == 0]   # [0, 4, 16]",
      },
      { t: "h", text: "Dict and set versions" },
      {
        t: "code",
        lang: "python",
        text: "words = [\"ant\", \"bee\", \"cat\", \"bee\"]\nlengths = {w: len(w) for w in words}   # {'ant': 3, 'bee': 3, 'cat': 3}\nunique_first = {w[0] for w in words}   # {'a', 'b', 'c'}\nflipped = {v: k for k, v in {\"x\": 1, \"y\": 2}.items()}",
      },
      { t: "h", text: "Generator expressions" },
      {
        t: "p",
        text: "Swap the square brackets for parentheses and you get a generator expression: it produces values on demand instead of building a list. Pass one straight to sum, any, all, max or min.",
      },
      {
        t: "code",
        lang: "python",
        text: "total = sum(x * x for x in range(1_000_000))  # no big list in memory\nhas_negative = any(n < 0 for n in nums)\nall_short = all(len(w) < 5 for w in words)",
      },
      { t: "h", text: "When not to use one" },
      {
        t: "list",
        items: [
          "When you only want side effects, like printing: write a plain loop.",
          "When it needs more than two for clauses or a long condition: readability wins.",
          "When you need try/except per item: use a helper function or a loop.",
        ],
      },
    ],
    quiz: [
      {
        q: "What is [c.upper() for c in \"ab\"]?",
        options: ["\"AB\"", "['A', 'B']", "('A', 'B')", "{'A', 'B'}"],
        answer: 1,
        why: "Square brackets make a list comprehension, giving a list of the upper-cased characters.",
      },
      {
        q: "What does (x for x in data) create?",
        options: ["A tuple", "A list", "A generator", "A set"],
        answer: 2,
        why: "Parentheses around a comprehension make a lazy generator expression, not a tuple.",
      },
      {
        q: "Where does the filter go in a list comprehension?",
        options: [
          "Before the for: [x if x > 0 for x in xs]",
          "After the for: [x for x in xs if x > 0]",
          "Inside the iterable only",
          "Filters are not allowed",
        ],
        answer: 1,
        why: "A filtering if goes after the for clause. An if/else before for is a conditional expression, which needs an else.",
      },
      {
        q: "Why prefer sum(x for x in xs) over sum([x for x in xs]) for huge inputs?",
        options: [
          "It gives a different result",
          "It avoids building a full list in memory",
          "sum can add a generator's values in parallel on several cores",
          "It sorts the values first",
        ],
        answer: 1,
        why: "The generator feeds values one at a time, so memory stays constant.",
      },
    ],
  },

  "py-errors": {
    title: "Errors and exceptions",
    minutes: 8,
    intro:
      "When something goes wrong, Python raises an exception that travels up the call stack until some code handles it. Handle the errors you can recover from, and let the rest surface with a clear message.",
    blocks: [
      { t: "h", text: "try, except, else, finally" },
      {
        t: "code",
        lang: "python",
        text: "def parse_age(text):\n    try:\n        age = int(text)\n    except ValueError:\n        print(f\"not a number: {text!r}\")\n        return None\n    else:\n        return age            # runs only if no exception\n    finally:\n        print(\"checked\")      # always runs",
      },
      { t: "h", text: "Catch narrowly" },
      {
        t: "p",
        text: "Name the exception you expect. A bare except: or except Exception: also catches typos and bugs you never meant to hide. Keep the try block small so you know which line raised.",
      },
      { t: "h", text: "Raising your own" },
      {
        t: "code",
        lang: "python",
        text: "class InsufficientFunds(Exception):\n    \"\"\"Raised when a withdrawal is larger than the balance.\"\"\"\n\ndef withdraw(balance, amount):\n    if amount <= 0:\n        raise ValueError(\"amount must be positive\")\n    if amount > balance:\n        raise InsufficientFunds(f\"need {amount - balance} more\")\n    return balance - amount",
      },
      { t: "h", text: "Common built-in exceptions" },
      {
        t: "table",
        caption: "What usually raises what",
        head: ["Exception", "Typical cause"],
        rows: [
          ["ValueError", "Right type, wrong value: int(\"x\")"],
          ["TypeError", "Wrong type: 1 + \"a\""],
          ["KeyError", "Missing dict key"],
          ["IndexError", "List index out of range"],
          ["AttributeError", "Object has no such attribute"],
          ["FileNotFoundError", "Opening a path that does not exist"],
        ],
      },
      { t: "h", text: "Chaining" },
      {
        t: "p",
        text: "Inside an except block, raise NewError(...) from err keeps the original exception attached, so the traceback shows both the low-level cause and your higher-level message.",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Swallowing errors with except: pass.",
          "Using exceptions for normal flow where a simple if would do.",
          "Raising the generic Exception instead of a specific or custom class.",
        ],
      },
    ],
    quiz: [
      {
        q: "When does the else block of a try statement run?",
        options: [
          "Always",
          "Only when an exception was raised and no except matched",
          "Only when no exception was raised in try",
          "Only after finally",
        ],
        answer: 2,
        why: "else runs when the try block completed without raising.",
      },
      {
        q: "Which exception does int(\"seven\") raise?",
        options: ["TypeError", "ValueError", "KeyError", "SyntaxError"],
        answer: 1,
        why: "The argument is a str, the right type, but its value cannot be converted.",
      },
      {
        q: "Why avoid a bare except:?",
        options: [
          "It is slower",
          "It catches everything, hiding bugs and even KeyboardInterrupt",
          "It only catches the exceptions you defined yourself, so built-in errors slip past",
          "It is removed in Python 3",
        ],
        answer: 1,
        why: "A bare except catches every exception, including ones that signal real bugs or a user pressing Ctrl+C.",
      },
      {
        q: "What does raise B() from a do?",
        options: [
          "Ignores a",
          "Raises a again, with B attached to it as a note",
          "Raises B and records a as its cause",
          "Raises both at once",
        ],
        answer: 2,
        why: "from sets __cause__, so the traceback shows a as the direct cause of B.",
      },
    ],
  },

  "py-files": {
    title: "Files and paths",
    minutes: 7,
    intro:
      "Reading and writing files is mostly about three things: opening them safely with with, choosing text or binary mode, and building paths with pathlib instead of string gluing.",
    blocks: [
      { t: "h", text: "Open with with" },
      {
        t: "code",
        lang: "python",
        text: "with open(\"notes.txt\", \"w\", encoding=\"utf-8\") as f:\n    f.write(\"first line\\n\")\n\nwith open(\"notes.txt\", encoding=\"utf-8\") as f:\n    for line in f:                 # one line at a time\n        print(line.rstrip(\"\\n\"))\n# the file is closed here, even after an error",
      },
      { t: "h", text: "Modes" },
      {
        t: "table",
        caption: "The mode string",
        head: ["Mode", "Meaning"],
        rows: [
          ["\"r\"", "Read text (the default)"],
          ["\"w\"", "Write text, emptying the file first"],
          ["\"a\"", "Append to the end"],
          ["\"x\"", "Create; fail if it already exists"],
          ["\"rb\" / \"wb\"", "Read or write bytes"],
        ],
      },
      { t: "h", text: "pathlib" },
      {
        t: "code",
        lang: "python",
        text: "from pathlib import Path\n\ndata = Path(\"data\")\ndata.mkdir(exist_ok=True)\nreport = data / \"report.txt\"       # joins with the right separator\nreport.write_text(\"ok\", encoding=\"utf-8\")\nprint(report.read_text(encoding=\"utf-8\"))\nfor p in data.glob(\"*.txt\"):\n    print(p.name, p.suffix, p.stat().st_size)",
      },
      { t: "h", text: "Structured formats" },
      {
        t: "code",
        lang: "python",
        text: "import json, csv\n\nwith open(\"cfg.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump({\"debug\": True}, f, indent=2)\n\nwith open(\"people.csv\", newline=\"\", encoding=\"utf-8\") as f:\n    for row in csv.DictReader(f):\n        print(row[\"name\"])",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting encoding=\"utf-8\": the default differs between systems.",
          "Opening with \"w\" when you meant \"a\" and wiping the file.",
          "Calling f.read() on a huge file; iterate line by line instead.",
        ],
      },
    ],
    quiz: [
      {
        q: "What is the main benefit of with open(...) as f?",
        options: [
          "It reads faster",
          "The file is closed automatically, even on errors",
          "It creates the file",
          "The whole file is read into memory before the block starts",
        ],
        answer: 1,
        why: "The with statement calls close on exit, whether the block finished normally or raised.",
      },
      {
        q: "Which mode adds to the end of an existing file?",
        options: ["\"w\"", "\"r\"", "\"a\"", "\"x\""],
        answer: 2,
        why: "\"a\" opens for appending; \"w\" truncates the file first.",
      },
      {
        q: "What does Path(\"a\") / \"b.txt\" produce?",
        options: ["A str \"a/b.txt\"", "A Path for a/b.txt", "A TypeError", "A division result"],
        answer: 1,
        why: "pathlib overloads / to join paths, returning a new Path.",
      },
      {
        q: "Which function writes a Python object as JSON to an open file?",
        options: ["json.dumps", "json.dump", "json.write", "json.save"],
        answer: 1,
        why: "json.dump writes to a file object; json.dumps returns a string.",
      },
    ],
  },

  "py-modules": {
    title: "Modules, packages and environments",
    minutes: 8,
    intro:
      "Any .py file is a module, and a folder of modules is a package. Virtual environments keep each project's installed libraries apart, and pyproject.toml describes how to build and install your own.",
    blocks: [
      { t: "h", text: "Importing" },
      {
        t: "code",
        lang: "python",
        text: "import math\nfrom statistics import mean\nimport datetime as dt\n\nprint(math.sqrt(16), mean([1, 2, 3]), dt.date.today())",
      },
      { t: "h", text: "Run as a script or import as a module" },
      {
        t: "code",
        lang: "python",
        text: "# greet.py\ndef greet(name):\n    return f\"hello {name}\"\n\nif __name__ == \"__main__\":   # true only when run directly\n    print(greet(\"world\"))",
      },
      { t: "h", text: "A package layout" },
      {
        t: "code",
        lang: "text",
        text: "my_project/\n  pyproject.toml\n  src/\n    shop/\n      __init__.py\n      cart.py\n      pricing.py\n  tests/\n    test_cart.py",
      },
      {
        t: "p",
        text: "Inside the package, cart.py can write from .pricing import total for a relative import. Python finds top-level modules by searching sys.path, which starts with the script's folder and then the installed site-packages.",
      },
      { t: "h", text: "Virtual environments and pip" },
      {
        t: "code",
        lang: "text",
        text: "python -m venv .venv\n# Windows: .venv\\Scripts\\activate   macOS/Linux: source .venv/bin/activate\npython -m pip install requests\npython -m pip install -e .       # install your own project in editable mode\npython -m pip freeze > requirements.txt",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Naming your file after a library, such as random.py, so imports find yours instead.",
          "Installing packages globally instead of into a venv.",
          "Circular imports between two modules; move the shared part into a third.",
          "Using from module import *: it hides where names come from.",
        ],
      },
    ],
    quiz: [
      {
        q: "When is __name__ equal to \"__main__\"?",
        options: [
          "Always inside a package",
          "When the file is run directly as a script",
          "When the file is imported by another script",
          "Only in __init__.py",
        ],
        answer: 1,
        why: "Running a file directly sets its __name__ to \"__main__\"; importing sets it to the module name.",
      },
      {
        q: "What is a virtual environment for?",
        options: [
          "Running Python faster",
          "Isolating a project's installed packages",
          "Compiling to machine code",
          "Sandboxing untrusted code so it cannot read your files",
        ],
        answer: 1,
        why: "A venv has its own site-packages, so projects can depend on different versions.",
      },
      {
        q: "Inside package shop, what does from .pricing import total mean?",
        options: [
          "Import from an installed top-level library that is named pricing",
          "Import from the pricing module in the same package",
          "Import from the parent folder",
          "Import a hidden file",
        ],
        answer: 1,
        why: "A single leading dot is a relative import from the current package.",
      },
      {
        q: "Which file describes a modern Python project's build settings and metadata?",
        options: ["setup.cfg only", "requirements.txt", "pyproject.toml", "__init__.py"],
        answer: 2,
        why: "pyproject.toml is the standard place for build system and project metadata.",
      },
    ],
  },

  "py-oop": {
    title: "Classes and objects",
    minutes: 10,
    intro:
      "A class bundles data with the functions that work on it. Each object made from the class keeps its own state, while methods are shared. Use classes when data and behaviour truly belong together.",
    blocks: [
      { t: "h", text: "A small class" },
      {
        t: "code",
        lang: "python",
        text: "class Account:\n    interest = 0.01                  # class attribute, shared\n\n    def __init__(self, owner, balance=0):\n        self.owner = owner           # instance attributes\n        self.balance = balance\n\n    def deposit(self, amount):\n        if amount <= 0:\n            raise ValueError(\"positive amounts only\")\n        self.balance += amount\n        return self.balance\n\nacc = Account(\"Mia\")\nacc.deposit(50)                      # Account.deposit(acc, 50)",
      },
      { t: "h", text: "self is just the object" },
      {
        t: "p",
        text: "acc.deposit(50) is shorthand for Account.deposit(acc, 50). That first parameter, by convention named self, is how a method reaches the object's own attributes.",
      },
      { t: "h", text: "Inheritance" },
      {
        t: "code",
        lang: "python",
        text: "class Savings(Account):\n    interest = 0.03\n\n    def deposit(self, amount):\n        result = super().deposit(amount)   # reuse the parent's logic\n        print(\"saved!\")\n        return result\n\nprint(isinstance(Savings(\"Li\"), Account))  # True",
      },
      { t: "h", text: "Properties, class methods, static methods" },
      {
        t: "cards",
        items: [
          { title: "@property", text: "A method read like an attribute, for computed or validated values." },
          { title: "@classmethod", text: "Receives the class as cls; good for alternative constructors like from_dict." },
          { title: "@staticmethod", text: "A plain function kept inside the class namespace." },
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "class Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius\n\n    @property\n    def fahrenheit(self):\n        return self.celsius * 9 / 5 + 32\n\n    @classmethod\n    def from_fahrenheit(cls, f):\n        return cls((f - 32) * 5 / 9)",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Forgetting self in a method signature.",
          "Putting a mutable list as a class attribute when each object needs its own.",
          "Deep inheritance trees; prefer composition: hold another object as an attribute.",
        ],
      },
    ],
    quiz: [
      {
        q: "What is self in a method?",
        options: [
          "A reserved keyword that always refers to the class",
          "The object the method was called on",
          "The class itself",
          "The parent class",
        ],
        answer: 1,
        why: "self is an ordinary parameter that receives the instance; the name is only a convention.",
      },
      {
        q: "What does super().deposit(amount) do in a subclass?",
        options: [
          "Calls the parent class's deposit on the same object",
          "Creates a separate parent object and deposits into that one",
          "Calls deposit on every class",
          "Raises an error",
        ],
        answer: 0,
        why: "super() finds the next class in the method resolution order and calls its method with the same self.",
      },
      {
        q: "A @classmethod receives which first argument?",
        options: ["The instance", "The class", "Nothing", "The module"],
        answer: 1,
        why: "Class methods get the class, conventionally named cls, which makes them good factories.",
      },
      {
        q: "Why define fahrenheit with @property?",
        options: [
          "So it can be read as t.fahrenheit without parentheses",
          "To make it private",
          "So its value is computed once when the object is made and then cached",
          "To make it a class attribute",
        ],
        answer: 0,
        why: "A property runs a method when the attribute is read, keeping a simple attribute-style interface.",
      },
    ],
  },

  "py-dunder": {
    title: "Special methods and dataclasses",
    minutes: 8,
    intro:
      "Methods with double underscores, like __len__ and __eq__, let your objects work with Python's built-in syntax: len(), ==, +, for loops and printing. Dataclasses write the common ones for you.",
    blocks: [
      { t: "h", text: "Hooking into built-in syntax" },
      {
        t: "table",
        caption: "A few special methods",
        head: ["You write", "Python calls"],
        rows: [
          ["repr(x) / the REPL", "x.__repr__()"],
          ["str(x) / print(x)", "x.__str__()"],
          ["len(x)", "x.__len__()"],
          ["a == b", "a.__eq__(b)"],
          ["a + b", "a.__add__(b)"],
          ["x[i]", "x.__getitem__(i)"],
          ["item in x", "x.__contains__(item)"],
        ],
      },
      {
        t: "code",
        lang: "python",
        text: "class Vector:\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n\n    def __add__(self, other):\n        return Vector(self.x + other.x, self.y + other.y)\n\n    def __eq__(self, other):\n        return isinstance(other, Vector) and (self.x, self.y) == (other.x, other.y)\n\n    def __repr__(self):\n        return f\"Vector({self.x}, {self.y})\"\n\nprint(Vector(1, 2) + Vector(3, 4))   # Vector(4, 6)",
      },
      { t: "h", text: "Dataclasses" },
      {
        t: "code",
        lang: "python",
        text: "from dataclasses import dataclass, field\n\n@dataclass(frozen=True)\nclass Point:\n    x: float\n    y: float = 0.0\n\n@dataclass\nclass Order:\n    id: int\n    items: list[str] = field(default_factory=list)\n\nprint(Point(1, 2) == Point(1, 2))   # True: __eq__ is generated\nprint(Order(7))                     # Order(id=7, items=[])",
      },
      {
        t: "p",
        text: "@dataclass reads the annotated class attributes and generates __init__, __repr__ and __eq__. frozen=True makes instances immutable and hashable. field(default_factory=list) gives each object its own fresh list.",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Defining __eq__ without thinking about __hash__: Python then makes the class unhashable.",
          "Calling dunder methods directly, like x.__len__(); call len(x).",
          "Using items: list = [] in a dataclass; it is rejected, use default_factory.",
        ],
      },
    ],
    quiz: [
      {
        q: "Which method does len(obj) call?",
        options: ["obj.length()", "obj.__len__()", "obj.size()", "obj.__count__()"],
        answer: 1,
        why: "len delegates to the object's __len__ special method.",
      },
      {
        q: "What does @dataclass generate by default?",
        options: [
          "__init__, __repr__ and __eq__",
          "Only __init__",
          "__hash__ and __lt__",
          "A database table",
        ],
        answer: 0,
        why: "By default a dataclass writes __init__, __repr__ and __eq__ from the annotated fields.",
      },
      {
        q: "Why use field(default_factory=list)?",
        options: [
          "So every instance gets its own new list",
          "So all instances can safely share one list",
          "To make the field private",
          "To freeze the list",
        ],
        answer: 0,
        why: "A plain mutable default would be shared; default_factory calls list() for each new object.",
      },
      {
        q: "What should __repr__ ideally return?",
        options: [
          "Nothing",
          "An unambiguous string, ideally one that recreates the object",
          "A short friendly message meant for the end users of the program to read",
          "The object's id",
        ],
        answer: 1,
        why: "repr is for developers: clear and, where possible, valid code to rebuild the value.",
      },
    ],
  },

  "py-iterators": {
    title: "Iterators and generators",
    minutes: 9,
    intro:
      "A for loop works by asking an object for an iterator and calling next on it until it raises StopIteration. Generators let you write such iterators as plain functions with yield, producing values lazily.",
    blocks: [
      { t: "h", text: "The protocol" },
      {
        t: "code",
        lang: "python",
        text: "it = iter([10, 20])\nprint(next(it))   # 10\nprint(next(it))   # 20\nnext(it)          # raises StopIteration: the loop's signal to stop",
      },
      {
        t: "p",
        text: "An iterable has __iter__, which returns an iterator. An iterator has __next__ and is also iterable (its __iter__ returns itself). A list is iterable but not an iterator; you can loop over it many times. An iterator is used up after one pass.",
      },
      { t: "h", text: "Generators" },
      {
        t: "code",
        lang: "python",
        text: "def countdown(n):\n    while n > 0:\n        yield n          # pause here and hand out n\n        n -= 1\n\nfor x in countdown(3):\n    print(x)             # 3 2 1\n\ndef read_records(path):\n    with open(path, encoding=\"utf-8\") as f:\n        for line in f:\n            if line.strip():\n                yield line.split(\",\")",
      },
      {
        t: "trace",
        label: "Calling next on countdown(3)",
        values: [3, 2, 1],
        steps: [
          { pointers: { yield: 0 }, window: [0, 0], text: "First next runs the body until yield 3 and pauses." },
          { pointers: { yield: 1 }, window: [0, 1], text: "Second next resumes after the yield, n becomes 2, yields 2." },
          { pointers: { yield: 2 }, window: [0, 2], text: "Third next yields 1. A fourth would end the loop and raise StopIteration." },
        ],
      },
      { t: "h", text: "itertools" },
      {
        t: "code",
        lang: "python",
        text: "from itertools import islice, count, chain, groupby\n\nprint(list(islice(count(5), 3)))       # [5, 6, 7]\nprint(list(chain([1, 2], (3, 4))))     # [1, 2, 3, 4]\nfor key, grp in groupby(\"aabbbc\"):\n    print(key, len(list(grp)))         # a 2 / b 3 / c 1",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Looping over the same generator twice: the second loop sees nothing.",
          "Calling list() on an infinite generator.",
          "Forgetting that groupby only groups neighbours; sort first if needed.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does calling a generator function return?",
        options: [
          "The first yielded value, after running the body up to that point",
          "A list of all values",
          "A generator object, without running the body yet",
          "None",
        ],
        answer: 2,
        why: "The body only starts running on the first next() call.",
      },
      {
        q: "Which exception tells a for loop that an iterator is finished?",
        options: ["IndexError", "StopIteration", "EOFError", "GeneratorExit"],
        answer: 1,
        why: "next raises StopIteration when there are no more items; for catches it and stops.",
      },
      {
        q: "What does list(islice(count(0), 4)) give?",
        options: ["[0, 1, 2, 3]", "[1, 2, 3, 4]", "An infinite loop", "[4]"],
        answer: 0,
        why: "count is infinite, but islice takes only the first four values.",
      },
      {
        q: "g = (x for x in [1, 2]); list(g); what is list(g) the second time?",
        options: ["[1, 2]", "[]", "[2]", "An error"],
        answer: 1,
        why: "A generator is exhausted after one pass, so the second list is empty.",
      },
    ],
  },

  "py-decorators": {
    title: "Closures, decorators and context managers",
    minutes: 9,
    intro:
      "Because functions are values, one function can wrap another to add behaviour such as timing, caching or logging. Context managers do the same for a block of code, guaranteeing set-up and clean-up.",
    blocks: [
      { t: "h", text: "Closures" },
      {
        t: "code",
        lang: "python",
        text: "def make_counter():\n    count = 0\n    def step():\n        nonlocal count\n        count += 1\n        return count\n    return step\n\ntick = make_counter()\ntick(); print(tick())   # 2: step remembers count",
      },
      { t: "h", text: "A decorator is a function that wraps a function" },
      {
        t: "code",
        lang: "python",
        text: "import functools, time\n\ndef timed(func):\n    @functools.wraps(func)           # keep name and docstring\n    def wrapper(*args, **kwargs):\n        start = time.perf_counter()\n        try:\n            return func(*args, **kwargs)\n        finally:\n            print(f\"{func.__name__}: {time.perf_counter() - start:.4f}s\")\n    return wrapper\n\n@timed                               # same as slow = timed(slow)\ndef slow(n):\n    return sum(range(n))",
      },
      { t: "h", text: "Ready-made decorators" },
      {
        t: "cards",
        items: [
          { title: "functools.cache", text: "Remembers results by argument; good for pure recursive functions." },
          { title: "property / classmethod", text: "Change how a method is reached on a class." },
          { title: "dataclass", text: "A class decorator that writes methods for you." },
        ],
      },
      { t: "h", text: "Context managers" },
      {
        t: "code",
        lang: "python",
        text: "from contextlib import contextmanager\nimport os\n\n@contextmanager\ndef working_dir(path):\n    old = os.getcwd()\n    os.chdir(path)\n    try:\n        yield                        # the with block runs here\n    finally:\n        os.chdir(old)                # always restored\n\nwith working_dir(\"/tmp\"):\n    print(os.getcwd())",
      },
      {
        t: "p",
        text: "A class can also be a context manager by defining __enter__ and __exit__. The with statement calls __enter__ on entry and __exit__ on the way out, with any exception passed in.",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Leaving out functools.wraps, so the wrapped function loses its name and docstring.",
          "Writing a wrapper that forgets to return func's result.",
          "Caching functions that depend on mutable or time-varying state.",
        ],
      },
    ],
    quiz: [
      {
        q: "@timed above def f(): ... is equivalent to what?",
        options: ["f = timed", "f = timed(f)", "timed = f(timed)", "f = f(timed)"],
        answer: 1,
        why: "Decorator syntax passes the function to the decorator and rebinds the name to the result.",
      },
      {
        q: "Why use functools.wraps in a decorator?",
        options: [
          "It lets the wrapper skip calling the original function when the same arguments were seen before",
          "It copies the original function's name, docstring and other metadata to the wrapper",
          "It is required for *args",
          "It caches results",
        ],
        answer: 1,
        why: "wraps copies __name__, __doc__ and friends so tools and tracebacks see the original identity.",
      },
      {
        q: "In a @contextmanager function, where does the with block's body run?",
        options: ["Before the function starts", "At the yield", "After return", "In a new thread"],
        answer: 1,
        why: "Code before yield is set-up, the block runs at the yield, and code after is clean-up.",
      },
      {
        q: "What lets an inner function rebind a variable of its enclosing function?",
        options: ["global", "nonlocal", "static", "self"],
        answer: 1,
        why: "nonlocal tells Python the name belongs to the nearest enclosing function scope.",
      },
    ],
  },

  "py-typing": {
    title: "Type hints",
    minutes: 8,
    intro:
      "Type hints describe what a function expects and returns. Python ignores them at run time, but editors and checkers such as mypy and pyright use them to catch mistakes before the code runs.",
    blocks: [
      { t: "h", text: "The basics" },
      {
        t: "code",
        lang: "python",
        text: "def greet(name: str, times: int = 1) -> str:\n    return \", \".join([f\"hi {name}\"] * times)\n\nscores: dict[str, list[int]] = {\"ana\": [90, 85]}\nmaybe_id: int | None = None",
      },
      { t: "h", text: "Useful building blocks" },
      {
        t: "table",
        caption: "Common annotations",
        head: ["Annotation", "Means"],
        rows: [
          ["list[int]", "A list of ints"],
          ["tuple[str, int]", "A pair: str then int"],
          ["X | None", "X or None (Optional)"],
          ["Callable[[int], str]", "A function from int to str"],
          ["Iterable[T]", "Anything you can loop over"],
          ["Literal[\"r\", \"w\"]", "Only those exact values"],
          ["Any", "Turns checking off for that value"],
        ],
      },
      { t: "h", text: "Generics and protocols" },
      {
        t: "code",
        lang: "python",
        text: "from typing import Protocol, TypeVar\nfrom collections.abc import Sequence\n\nT = TypeVar(\"T\")\n\ndef first(items: Sequence[T]) -> T:\n    return items[0]\n\nclass Closable(Protocol):\n    def close(self) -> None: ...\n\ndef shutdown(thing: Closable) -> None:   # any object with close() fits\n    thing.close()",
      },
      {
        t: "p",
        text: "A Protocol describes a shape rather than a parent class: any object with the right methods matches, which is static duck typing. Newer Python versions also allow def first[T](items: Sequence[T]) -> T without a separate TypeVar.",
      },
      { t: "h", text: "Running a checker" },
      {
        t: "code",
        lang: "text",
        text: "python -m pip install mypy\nmypy src/",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Expecting hints to stop wrong values at run time: they do not.",
          "Sprinkling Any everywhere, which hides the errors you wanted to find.",
          "Annotating parameters as list when any Iterable or Sequence would do.",
        ],
      },
    ],
    quiz: [
      {
        q: "What happens at run time if you pass an int to a parameter hinted as str?",
        options: [
          "A TypeError is raised",
          "Nothing special; hints are not enforced",
          "Python converts the int to a str for you",
          "A warning is printed",
        ],
        answer: 1,
        why: "Python stores annotations but does not check them; a static checker reports the mismatch instead.",
      },
      {
        q: "How do you hint 'an int or None'?",
        options: ["int?", "int | None", "Maybe[int]", "int or None"],
        answer: 1,
        why: "The | union syntax (or Optional[int]) expresses a value that may be None.",
      },
      {
        q: "What does a Protocol class check?",
        options: [
          "That the object was created from a class that inherits from the Protocol",
          "That the object has the required methods and attributes",
          "The object's run-time type",
          "Nothing at all",
        ],
        answer: 1,
        why: "Protocols use structural typing: matching methods are enough, no inheritance needed.",
      },
      {
        q: "In def first(items: Sequence[T]) -> T, what does T express?",
        options: [
          "The function may return any type, whatever the input holds",
          "The return type matches the element type of the input",
          "T must be a tuple",
          "T is a string",
        ],
        answer: 1,
        why: "A type variable links types: a Sequence[str] gives a str back, a Sequence[int] an int.",
      },
    ],
  },

  "py-testing": {
    title: "Testing",
    minutes: 8,
    intro:
      "Automated tests run your code with known inputs and check the outputs, so you can change things without fear. pytest is the usual tool: plain functions and plain assert statements.",
    blocks: [
      { t: "h", text: "A first test" },
      {
        t: "code",
        lang: "python",
        text: "# shop/pricing.py\ndef apply_discount(price: float, percent: float) -> float:\n    if not 0 <= percent <= 100:\n        raise ValueError(\"percent out of range\")\n    return round(price * (1 - percent / 100), 2)\n\n# tests/test_pricing.py\nimport pytest\nfrom shop.pricing import apply_discount\n\ndef test_ten_percent_off():\n    assert apply_discount(50, 10) == 45\n\ndef test_rejects_bad_percent():\n    with pytest.raises(ValueError):\n        apply_discount(50, 150)",
      },
      {
        t: "p",
        text: "Run python -m pytest from the project root. pytest finds files named test_*.py, runs every function whose name starts with test, and on failure shows the values on both sides of the assert.",
      },
      { t: "h", text: "Parametrize and fixtures" },
      {
        t: "code",
        lang: "python",
        text: "@pytest.mark.parametrize(\"price, pct, expected\", [\n    (100, 0, 100),\n    (100, 25, 75),\n    (80, 50, 40),\n])\ndef test_discount_table(price, pct, expected):\n    assert apply_discount(price, pct) == expected\n\n@pytest.fixture\ndef cart():\n    return {\"apple\": 2}           # fresh for every test that asks\n\ndef test_cart_has_apple(cart):\n    assert \"apple\" in cart",
      },
      { t: "h", text: "What makes a good test" },
      {
        t: "list",
        items: [
          "One behaviour per test, with a name that says what it checks.",
          "Arrange, act, assert: set up, call once, check.",
          "Test the edges: empty input, zero, the largest value, bad input.",
          "No dependence on other tests or on run order.",
          "Fake slow or outside things (network, clock) with fixtures or unittest.mock.",
        ],
      },
      { t: "h", text: "unittest in the standard library" },
      {
        t: "p",
        text: "unittest ships with Python and uses classes that subclass unittest.TestCase with methods like assertEqual. pytest can run those tests too, so you can mix the two.",
      },
    ],
    quiz: [
      {
        q: "Which function would pytest collect as a test by default?",
        options: ["check_total()", "test_total()", "total_test()", "TestTotal()"],
        answer: 1,
        why: "pytest collects functions whose names start with test in files named test_*.py or *_test.py.",
      },
      {
        q: "How do you check that code raises ValueError in pytest?",
        options: [
          "assert raises ValueError",
          "with pytest.raises(ValueError): ...",
          "try/except and print",
          "@pytest.error(ValueError)",
        ],
        answer: 1,
        why: "pytest.raises is a context manager that fails the test if the block does not raise the given exception.",
      },
      {
        q: "What does @pytest.mark.parametrize do?",
        options: [
          "Runs one test function with several sets of arguments",
          "Skips a test",
          "Runs all the tests in the file in parallel on several CPU cores",
          "Creates a fixture",
        ],
        answer: 0,
        why: "Each tuple of values becomes its own test case.",
      },
      {
        q: "How does a test get a fixture's value?",
        options: [
          "By importing it",
          "By naming the fixture as a parameter",
          "By calling fixture()",
          "By assigning the fixture to a global variable first",
        ],
        answer: 1,
        why: "pytest matches parameter names to fixtures and passes in each fixture's return value.",
      },
    ],
  },

  "py-async": {
    title: "Async with asyncio",
    minutes: 9,
    intro:
      "Async code lets one thread juggle many tasks that spend most of their time waiting, such as network calls. While one task awaits, the event loop runs another. It helps I/O-bound work, not heavy computation.",
    blocks: [
      { t: "h", text: "Coroutines and await" },
      {
        t: "code",
        lang: "python",
        text: "import asyncio\n\nasync def fetch(name: str, delay: float) -> str:\n    await asyncio.sleep(delay)       # gives control back while waiting\n    return f\"{name} done\"\n\nasync def main():\n    print(await fetch(\"a\", 1))\n\nasyncio.run(main())                  # starts the event loop",
      },
      {
        t: "p",
        text: "Calling an async def function does not run it; it returns a coroutine object. Something must await it, or wrap it in a task, for it to run. await can only appear inside async def.",
      },
      { t: "h", text: "Running things at the same time" },
      {
        t: "code",
        lang: "python",
        text: "async def main():\n    results = await asyncio.gather(\n        fetch(\"a\", 1),\n        fetch(\"b\", 1),\n        fetch(\"c\", 1),\n    )\n    print(results)        # about 1 second in total, not 3\n\n    async with asyncio.TaskGroup() as tg:     # Python 3.11+\n        t1 = tg.create_task(fetch(\"x\", 0.5))\n        t2 = tg.create_task(fetch(\"y\", 0.2))\n    print(t1.result(), t2.result())",
      },
      { t: "h", text: "Sequential versus concurrent" },
      {
        t: "table",
        caption: "Three one-second waits",
        head: ["Style", "Total time"],
        rows: [
          ["await one after another", "about 3 s"],
          ["asyncio.gather or TaskGroup", "about 1 s"],
          ["time.sleep inside async code", "about 3 s and blocks everything"],
        ],
      },
      { t: "h", text: "Timeouts and limits" },
      {
        t: "code",
        lang: "python",
        text: "async def guarded(sem: asyncio.Semaphore, name: str):\n    async with sem:                       # at most N at once\n        async with asyncio.timeout(2):    # Python 3.11+\n            return await fetch(name, 1)",
      },
      { t: "h", text: "Mistakes to avoid" },
      {
        t: "list",
        items: [
          "Calling blocking functions like time.sleep or requests.get inside async code; use async libraries or asyncio.to_thread.",
          "Forgetting await, which leaves a coroutine that never runs.",
          "Using async for CPU-heavy work; use processes for that.",
        ],
      },
    ],
    quiz: [
      {
        q: "What does calling an async def function return?",
        options: ["Its result", "A coroutine object", "A thread", "None"],
        answer: 1,
        why: "The body runs only when the coroutine is awaited or scheduled as a task.",
      },
      {
        q: "Three tasks each await asyncio.sleep(1) under asyncio.gather. Roughly how long does it take?",
        options: ["3 seconds", "1 second", "0 seconds", "It depends on CPU cores"],
        answer: 1,
        why: "The waits overlap on one event loop, so the total is about the longest single wait.",
      },
      {
        q: "Why is time.sleep(1) harmful inside a coroutine?",
        options: [
          "Python raises an error because blocking calls are banned there",
          "It blocks the whole event loop, so no other task runs",
          "It sleeps for less time",
          "It creates a new thread",
        ],
        answer: 1,
        why: "time.sleep does not yield to the loop; use await asyncio.sleep instead.",
      },
      {
        q: "Which kind of work benefits most from asyncio?",
        options: [
          "Many network requests that mostly wait",
          "Long number crunching loops written in Python",
          "Image resizing",
          "Sorting a big list",
        ],
        answer: 0,
        why: "asyncio overlaps waiting time; CPU-bound work still runs one piece at a time.",
      },
    ],
  },
};
