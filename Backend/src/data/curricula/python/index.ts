import type { TopicCourse, TopicPractice } from "../topic.js";
import { PYTHON_LESSONS } from "./lessons.js";

// The ready-made Python course: from first values to async code. Each group has
// a lesson and quiz (lessons.ts), practice on free pages, and a checkpoint.

const DOCS = "https://docs.python.org/3";
const EX = "https://exercism.org/tracks/python/exercises";

const ex = (slug: string, title: string, difficulty: TopicPractice["difficulty"], note: string): TopicPractice => ({
  key: `p:py-${slug}`,
  title,
  url: `${EX}/${slug}`,
  difficulty,
  note,
});

const doc = (slug: string, title: string, path: string, difficulty: TopicPractice["difficulty"], note: string): TopicPractice => ({
  key: `p:py-${slug}`,
  title,
  url: `${DOCS}/${path}`,
  difficulty,
  note,
});

export const python: TopicCourse = {
  id: "python",
  name: "Python",
  summary:
    "Python from first values to classes, generators, type hints, testing and asyncio, in 15 groups. Each group has a lesson, a quiz, practice on free sites and a checkpoint.",
  aliases: ["python", "python3", "py", "learn python", "python programming"],
  goal: "Write clean, tested, idiomatic Python",
  level: "Beginner",
  version: 2,
  groups: [
    {
      id: "py-basics",
      name: "Values, names and types",
      about: "Numbers, strings, booleans and None; how names refer to values; basic operators and f-strings.",
      practice: [
        doc("tutorial-intro", "Tutorial: an informal introduction", "tutorial/introduction.html", "Easy", "Try the examples yourself: run python in a terminal, or use the live shell on python.org, to get a prompt that runs one line at a time (a REPL)."),
        ex("hello-world", "Hello World", "Easy", "Your first Exercism exercise. Sign up there (it is free) and use its in-browser editor, so there is nothing to install."),
        ex("guidos-gorgeous-lasagna", "Guido's Gorgeous Lasagna", "Easy", "Variables, arithmetic and small functions."),
        ex("currency-exchange", "Currency Exchange", "Easy", "int and float arithmetic."),
      ],
    },
    {
      id: "py-control",
      name: "Control flow",
      about: "if/elif/else, for and while loops, range, enumerate, zip, break/continue and match.",
      after: ["py-basics"],
      practice: [
        doc("tutorial-controlflow", "Tutorial: more control flow tools", "tutorial/controlflow.html", "Easy", "Read up to the section on defining functions."),
        ex("ghost-gobble-arcade-game", "Ghost Gobble Arcade Game", "Easy", "Boolean logic."),
        ex("meltdown-mitigation", "Meltdown Mitigation", "Easy", "Conditionals and comparisons."),
        ex("leap", "Leap", "Easy", "Combine conditions cleanly."),
        ex("raindrops", "Raindrops", "Easy", "Branching and building a string."),
      ],
    },
    {
      id: "py-functions",
      name: "Functions",
      about: "Parameters, defaults, *args and **kwargs, keyword-only arguments, scope, lambdas and functions as values.",
      after: ["py-control"],
      practice: [
        doc("tutorial-defining-functions", "Tutorial: defining functions", "tutorial/controlflow.html#defining-functions", "Easy", "Includes default and keyword arguments."),
        ex("collatz-conjecture", "Collatz Conjecture", "Easy", "A loop inside a function with input checks."),
        ex("grains", "Grains", "Easy", "Return values and raising on bad input."),
        ex("sum-of-multiples", "Sum of Multiples", "Medium", "Small helper functions working together."),
      ],
    },
    {
      id: "py-collections",
      name: "Lists, tuples, dicts and sets",
      about: "The four built-in containers, their main methods, unpacking, copying and choosing the right one.",
      after: ["py-control"],
      practice: [
        doc("tutorial-datastructures", "Tutorial: data structures", "tutorial/datastructures.html", "Easy", "Lists, tuples, sets and dicts."),
        ex("card-games", "Card Games", "Easy", "List operations."),
        ex("inventory-management", "Inventory Management", "Easy", "Dict methods."),
        ex("word-count", "Word Count", "Medium", "Counting with a dict."),
        ex("isogram", "Isogram", "Easy", "Sets for duplicate checks."),
      ],
    },
    {
      id: "py-comprehensions",
      name: "Comprehensions",
      about: "List, dict and set comprehensions, generator expressions, and any/all/sum over them.",
      after: ["py-functions", "py-collections"],
      practice: [
        doc("tutorial-list-comprehensions", "Tutorial: list comprehensions", "tutorial/datastructures.html#list-comprehensions", "Easy", "Includes nested comprehensions."),
        ex("making-the-grade", "Making the Grade", "Easy", "Loops you can turn into comprehensions."),
        ex("pangram", "Pangram", "Easy", "A one-line all() or set solution."),
        ex("matrix", "Matrix", "Medium", "Build rows and columns with comprehensions."),
      ],
    },
    {
      id: "py-errors",
      name: "Errors and exceptions",
      about: "try/except/else/finally, catching narrowly, raising and defining exceptions, and chaining.",
      after: ["py-functions"],
      practice: [
        doc("tutorial-errors", "Tutorial: errors and exceptions", "tutorial/errors.html", "Easy", "Handling, raising and user-defined exceptions."),
        doc("builtin-exceptions", "Built-in exceptions reference", "library/exceptions.html", "Easy", "Skim the class hierarchy."),
        ex("phone-number", "Phone Number", "Medium", "Raise ValueError with clear messages."),
        ex("bank-account", "Bank Account", "Hard", "Validate state and raise errors."),
      ],
    },
    {
      id: "py-files",
      name: "Files and paths",
      about: "Opening files with with, text and binary modes, encodings, pathlib, and reading JSON and CSV.",
      after: ["py-errors", "py-collections"],
      practice: [
        doc("tutorial-reading-files", "Tutorial: reading and writing files", "tutorial/inputoutput.html#reading-and-writing-files", "Easy", "Modes, with, and saving JSON."),
        doc("pathlib", "pathlib reference", "library/pathlib.html", "Medium", "Try the basic-use examples."),
        doc("csv", "csv module reference", "library/csv.html", "Medium", "Read with DictReader, write with DictWriter."),
      ],
    },
    {
      id: "py-modules",
      name: "Modules, packages and environments",
      about: "Imports, __name__ == \"__main__\", package layout, relative imports, venv, pip and pyproject.toml.",
      after: ["py-functions"],
      practice: [
        doc("tutorial-modules", "Tutorial: modules", "tutorial/modules.html", "Easy", "Modules, packages and the search path."),
        doc("tutorial-venv", "Tutorial: virtual environments and packages", "tutorial/venv.html", "Easy", "Create a venv and install a package."),
        {
          key: "p:py-packaging-projects",
          title: "Packaging Python projects",
          url: "https://packaging.python.org/en/latest/tutorials/packaging-projects/",
          difficulty: "Medium",
          note: "Build a package with pyproject.toml.",
        },
      ],
    },
    {
      id: "py-oop",
      name: "Classes and objects",
      about: "Classes, instances, self, class versus instance attributes, inheritance, super, properties and class methods.",
      after: ["py-functions", "py-collections"],
      practice: [
        doc("tutorial-classes", "Tutorial: classes", "tutorial/classes.html", "Medium", "Read up to iterators."),
        ex("ellens-alien-game", "Ellen's Alien Game", "Easy", "A first class with methods."),
        ex("clock", "Clock", "Medium", "State, arithmetic and equality."),
        ex("robot-name", "Robot Name", "Medium", "Instance and class state."),
      ],
    },
    {
      id: "py-dunder",
      name: "Special methods and dataclasses",
      about: "__repr__, __eq__, __len__, operator overloading and generating them with @dataclass.",
      after: ["py-oop"],
      practice: [
        doc("data-model", "Data model: special method names", "reference/datamodel.html#special-method-names", "Hard", "Reference for every dunder hook."),
        doc("dataclasses", "dataclasses reference", "library/dataclasses.html", "Medium", "Fields, defaults and frozen classes."),
        ex("complex-numbers", "Complex Numbers", "Medium", "Overload arithmetic operators."),
      ],
    },
    {
      id: "py-iterators",
      name: "Iterators and generators",
      about: "The iterator protocol, yield, lazy pipelines and the itertools module.",
      after: ["py-comprehensions", "py-oop"],
      practice: [
        doc("tutorial-generators", "Tutorial: generators", "tutorial/classes.html#generators", "Medium", "Also read the iterators section above it."),
        doc("itertools", "itertools reference", "library/itertools.html", "Hard", "Try the recipes at the end."),
        ex("simple-linked-list", "Simple Linked List", "Medium", "Make a custom class iterable."),
      ],
    },
    {
      id: "py-decorators",
      name: "Closures, decorators and context managers",
      about: "Closures and nonlocal, writing decorators with functools.wraps, caching, and with-statement helpers.",
      after: ["py-functions", "py-errors"],
      practice: [
        doc("functools", "functools reference", "library/functools.html", "Medium", "cache, wraps and partial."),
        doc("contextlib", "contextlib reference", "library/contextlib.html", "Medium", "Write a @contextmanager helper."),
        doc("glossary-decorator", "Glossary: decorator", "glossary.html#term-decorator", "Easy", "The precise definition."),
      ],
    },
    {
      id: "py-typing",
      name: "Type hints",
      about: "Annotating functions and variables, unions, generics, protocols and running a type checker.",
      after: ["py-oop", "py-modules"],
      practice: [
        doc("typing", "typing reference", "library/typing.html", "Medium", "Generics, Protocol and Literal."),
        {
          key: "p:py-mypy-getting-started",
          title: "mypy: getting started",
          url: "https://mypy.readthedocs.io/en/stable/getting_started.html",
          difficulty: "Easy",
          note: "Check a small project of your own.",
        },
        {
          key: "p:py-mypy-cheat-sheet",
          title: "mypy: type hints cheat sheet",
          url: "https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html",
          difficulty: "Easy",
          note: "Annotate an earlier exercise using it.",
        },
      ],
    },
    {
      id: "py-testing",
      name: "Testing",
      about: "Writing pytest tests, asserting errors, parametrize, fixtures, mocking and unittest basics.",
      after: ["py-modules", "py-errors"],
      practice: [
        {
          key: "p:py-pytest-getting-started",
          title: "pytest: get started",
          url: "https://docs.pytest.org/en/stable/getting-started.html",
          difficulty: "Easy",
          note: "Write and run your first tests.",
        },
        {
          key: "p:py-pytest-fixtures",
          title: "pytest: how to use fixtures",
          url: "https://docs.pytest.org/en/stable/how-to/fixtures.html",
          difficulty: "Medium",
          note: "Share set-up between tests.",
        },
        doc("unittest-mock", "unittest.mock reference", "library/unittest.mock.html", "Hard", "Replace a slow dependency in a test."),
        doc("unittest", "unittest reference", "library/unittest.html", "Medium", "The standard-library test framework."),
      ],
    },
    {
      id: "py-async",
      name: "Async with asyncio",
      about: "Coroutines, await, running tasks concurrently with gather and TaskGroup, timeouts and avoiding blocking calls.",
      after: ["py-iterators", "py-decorators"],
      practice: [
        doc("asyncio", "asyncio overview", "library/asyncio.html", "Easy", "The entry page and hello-world example."),
        doc("asyncio-task", "Coroutines and tasks", "library/asyncio-task.html", "Medium", "gather, TaskGroup and timeouts."),
        doc("asyncio-sync", "asyncio synchronization primitives", "library/asyncio-sync.html", "Hard", "Limit concurrency with a Semaphore."),
      ],
    },
  ],
  lessons: PYTHON_LESSONS,
};
