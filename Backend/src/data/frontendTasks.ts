// React tasks for the frontend round. The component must be named App.
export type FrontendTask = {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  statement: string;
  requirements: string[];
  starter: string;
};

// Before a task's id wherever attempts and the backlog also hold coding problems.
export const TASK_PREFIX = "react:";

export const FRONTEND_TASKS: FrontendTask[] = [
  {
    id: "counter",
    title: "Counter with limits",
    difficulty: "easy",
    statement: "Build a counter that stays between 0 and 10.",
    requirements: [
      "Shows the current value, starting at 0",
      "Buttons increase and decrease it by one",
      "A button is disabled when it would leave the range",
      "A reset button returns to 0",
    ],
    starter: `function App() {
  return <h1>Counter</h1>;
}`,
  },
  {
    id: "todo-list",
    title: "To-do list",
    difficulty: "medium",
    statement: "Build a small to-do list.",
    requirements: [
      "A labelled input adds a to-do on Enter or with a button",
      "Empty to-dos are not added",
      "Each to-do can be marked done and removed",
      "Shows how many are left",
    ],
    starter: `function App() {
  const [todos, setTodos] = useState([]);

  return <h1>To-dos</h1>;
}`,
  },
  {
    id: "search-filter",
    title: "Searchable list",
    difficulty: "medium",
    statement: "Filter a list of languages as the user types.",
    requirements: [
      "A labelled search input filters without regard to case",
      "Shows a message when nothing matches",
      "Shows how many results there are",
      "A button clears the search",
    ],
    starter: `const LANGUAGES = ["JavaScript", "TypeScript", "Python", "Go", "Rust", "Java", "Kotlin"];

function App() {
  return <h1>Languages</h1>;
}`,
  },
  {
    id: "tabs",
    title: "Accessible tabs",
    difficulty: "hard",
    statement: "Build a tabs component with three panels.",
    requirements: [
      "Uses the tablist, tab and tabpanel roles with correct aria attributes",
      "Clicking a tab shows its panel",
      "Left and right arrow keys move between tabs",
      "Only the selected tab is in the tab order",
    ],
    starter: `const TABS = [
  { name: "Overview", body: "What this is." },
  { name: "Setup", body: "How to start." },
  { name: "Help", body: "Where to ask." },
];

function App() {
  return <h1>Tabs</h1>;
}`,
  },
];

export const findTask = (id: string) => FRONTEND_TASKS.find((t) => t.id === id);
