import type { TopicCourse } from "../topic.js";
import { REACT_LESSONS } from "./lessons.js";

// The ready-made React course. Group ids start with "react-" because lessons
// are looked up by group id across every course.

const L = "https://react.dev/learn/";
const R = "https://react.dev/reference/react/";

export const react: TopicCourse = {
  id: "react",
  name: "React",
  summary:
    "Build user interfaces with React in 15 topics, from JSX and components through state, effects, context, routing, data fetching, performance, testing and TypeScript. Take the JavaScript course (javascript) first: this course assumes modern JavaScript.",
  aliases: ["react", "reactjs", "react.js", "react js", "react hooks", "frontend", "front end"],
  goal: "Build and test real React apps with confidence",
  level: "Intermediate",
  version: 1,
  groups: [
    {
      id: "react-jsx",
      name: "JSX and components",
      about: "Components as functions that return JSX, and how to embed JavaScript in markup.",
      practice: [
        { key: "p:react-first-component", title: "Your first component", url: `${L}your-first-component`, difficulty: "Easy", note: "Do the challenges at the end of the page." },
        { key: "p:react-writing-jsx", title: "Writing markup with JSX", url: `${L}writing-markup-with-jsx`, difficulty: "Easy", note: "Convert the HTML in the challenge to JSX." },
        { key: "p:react-curly-braces", title: "JavaScript in JSX with curly braces", url: `${L}javascript-in-jsx-with-curly-braces`, difficulty: "Easy", note: "Practise expressions inside braces." },
      ],
    },
    {
      id: "react-props",
      name: "Props and conditional rendering",
      about: "Passing data into components with props, children, and showing parts of the UI conditionally.",
      after: ["react-jsx"],
      practice: [
        { key: "p:react-passing-props", title: "Passing props to a component", url: `${L}passing-props-to-a-component`, difficulty: "Easy", note: "Extract a component and pass it props." },
        { key: "p:react-conditional", title: "Conditional rendering", url: `${L}conditional-rendering`, difficulty: "Easy", note: "Use ?: and && in the challenges." },
        { key: "p:react-pure", title: "Keeping components pure", url: `${L}keeping-components-pure`, difficulty: "Medium", note: "Find and fix impure rendering." },
      ],
    },
    {
      id: "react-state",
      name: "State",
      about: "useState, how renders snapshot state, batching, and updating objects and arrays without mutation.",
      after: ["react-props"],
      practice: [
        { key: "p:react-state-memory", title: "State: a component's memory", url: `${L}state-a-components-memory`, difficulty: "Easy", note: "Finish the gallery challenges." },
        { key: "p:react-queueing", title: "Queueing a series of state updates", url: `${L}queueing-a-series-of-state-updates`, difficulty: "Medium", note: "Predict results, then fix the counter." },
        { key: "p:react-update-objects", title: "Updating objects in state", url: `${L}updating-objects-in-state`, difficulty: "Medium", note: "Replace mutation with copies." },
        { key: "p:react-update-arrays", title: "Updating arrays in state", url: `${L}updating-arrays-in-state`, difficulty: "Medium", note: "Add, remove and change items immutably." },
      ],
    },
    {
      id: "react-events",
      name: "Events",
      about: "Handling clicks and input, passing handlers as props, propagation and default behaviour.",
      after: ["react-props"],
      practice: [
        { key: "p:react-responding-events", title: "Responding to events", url: `${L}responding-to-events`, difficulty: "Easy", note: "Fix the broken handlers in the challenges." },
        { key: "p:react-adding-interactivity", title: "Adding interactivity overview", url: `${L}adding-interactivity`, difficulty: "Easy", note: "Read the chapter overview and try its examples." },
      ],
    },
    {
      id: "react-lists",
      name: "Lists and keys",
      about: "Rendering arrays with map, why keys must be stable, and how keys preserve or reset state.",
      after: ["react-state"],
      practice: [
        { key: "p:react-rendering-lists", title: "Rendering lists", url: `${L}rendering-lists`, difficulty: "Easy", note: "Filter and map lists with keys." },
        { key: "p:react-preserving-state", title: "Preserving and resetting state", url: `${L}preserving-and-resetting-state`, difficulty: "Medium", note: "Use keys to reset state on purpose." },
      ],
    },
    {
      id: "react-forms",
      name: "Forms and sharing state",
      about: "Controlled inputs, modelling UI states, lifting state up to share it between components.",
      after: ["react-state", "react-events"],
      practice: [
        { key: "p:react-input-state", title: "Reacting to input with state", url: `${L}reacting-to-input-with-state`, difficulty: "Medium", note: "Model a form as states, not toggles." },
        { key: "p:react-state-structure", title: "Choosing the state structure", url: `${L}choosing-the-state-structure`, difficulty: "Medium", note: "Remove redundant state." },
        { key: "p:react-sharing-state", title: "Sharing state between components", url: `${L}sharing-state-between-components`, difficulty: "Medium", note: "Lift state to the closest common parent." },
      ],
    },
    {
      id: "react-effects",
      name: "Effects",
      about: "useEffect to sync with outside systems, dependencies, cleanup, and when not to use an effect.",
      after: ["react-state"],
      practice: [
        { key: "p:react-sync-effects", title: "Synchronizing with effects", url: `${L}synchronizing-with-effects`, difficulty: "Medium", note: "Write effects with cleanup." },
        { key: "p:react-no-effect", title: "You might not need an effect", url: `${L}you-might-not-need-an-effect`, difficulty: "Medium", note: "Replace effects with render-time code." },
        { key: "p:react-effect-lifecycle", title: "Lifecycle of reactive effects", url: `${L}lifecycle-of-reactive-effects`, difficulty: "Hard", note: "Fix dependency bugs." },
      ],
    },
    {
      id: "react-refs",
      name: "Refs",
      about: "useRef for values that do not trigger renders, and for reaching DOM nodes.",
      after: ["react-effects"],
      practice: [
        { key: "p:react-ref-values", title: "Referencing values with refs", url: `${L}referencing-values-with-refs`, difficulty: "Medium", note: "Use refs for timers and IDs." },
        { key: "p:react-ref-dom", title: "Manipulating the DOM with refs", url: `${L}manipulating-the-dom-with-refs`, difficulty: "Medium", note: "Focus and scroll with refs." },
      ],
    },
    {
      id: "react-context",
      name: "Context and reducers",
      about: "useReducer for complex updates and context for passing data deep without prop drilling.",
      after: ["react-forms"],
      practice: [
        { key: "p:react-reducer", title: "Extracting state logic into a reducer", url: `${L}extracting-state-logic-into-a-reducer`, difficulty: "Medium", note: "Turn handlers into actions." },
        { key: "p:react-context", title: "Passing data deeply with context", url: `${L}passing-data-deeply-with-context`, difficulty: "Medium", note: "Replace prop drilling with context." },
        { key: "p:react-reducer-context", title: "Scaling up with reducer and context", url: `${L}scaling-up-with-reducer-and-context`, difficulty: "Hard", note: "Combine both in a provider." },
      ],
    },
    {
      id: "react-custom-hooks",
      name: "Custom hooks",
      about: "Extracting reusable stateful logic into functions that start with use.",
      after: ["react-effects", "react-refs"],
      practice: [
        { key: "p:react-custom-hooks", title: "Reusing logic with custom hooks", url: `${L}reusing-logic-with-custom-hooks`, difficulty: "Hard", note: "Extract hooks in the challenges." },
        { key: "p:react-rules-of-hooks", title: "Rules of Hooks", url: "https://react.dev/reference/rules/rules-of-hooks", difficulty: "Easy", note: "Know where hooks may be called." },
      ],
    },
    {
      id: "react-routing",
      name: "Routing",
      about: "Mapping URLs to components with a router: routes, links, params and nested layouts.",
      after: ["react-lists", "react-forms"],
      practice: [
        { key: "p:react-router-install", title: "React Router: installation", url: "https://reactrouter.com/start/library/installation", difficulty: "Easy", note: "Set up a router in a Vite app." },
        { key: "p:react-router-routing", title: "React Router: routing", url: "https://reactrouter.com/start/library/routing", difficulty: "Medium", note: "Build nested routes with a layout and a param." },
      ],
    },
    {
      id: "react-data-fetching",
      name: "Data fetching",
      about: "Loading server data with loading and error states, avoiding races, and using a query library.",
      after: ["react-effects", "react-custom-hooks"],
      practice: [
        { key: "p:react-fetch-effects", title: "Fetching data with effects", url: `${R}useEffect#fetching-data-with-effects`, difficulty: "Medium", note: "Handle races with an ignore flag." },
        { key: "p:react-tanstack-query", title: "TanStack Query quick start", url: "https://tanstack.com/query/latest/docs/framework/react/quick-start", difficulty: "Medium", note: "Fetch and mutate with a query library." },
      ],
    },
    {
      id: "react-performance",
      name: "Performance and memoization",
      about: "Why components re-render, and when memo, useMemo and useCallback actually help.",
      after: ["react-context", "react-custom-hooks"],
      practice: [
        { key: "p:react-memo", title: "memo", url: `${R}memo`, difficulty: "Medium", note: "Skip re-rendering with unchanged props." },
        { key: "p:react-usememo", title: "useMemo", url: `${R}useMemo`, difficulty: "Medium", note: "Cache an expensive calculation." },
        { key: "p:react-usecallback", title: "useCallback", url: `${R}useCallback`, difficulty: "Medium", note: "Keep a handler stable for a memoized child." },
      ],
    },
    {
      id: "react-testing",
      name: "Testing",
      about: "Testing components the way users use them with Vitest and React Testing Library.",
      after: ["react-data-fetching"],
      practice: [
        { key: "p:react-rtl-intro", title: "React Testing Library intro", url: "https://testing-library.com/docs/react-testing-library/intro/", difficulty: "Easy", note: "Render and query a component." },
        { key: "p:react-rtl-queries", title: "Which query should I use?", url: "https://testing-library.com/docs/queries/about/", difficulty: "Medium", note: "Prefer role and label queries." },
        { key: "p:react-vitest-guide", title: "Vitest getting started", url: "https://vitest.dev/guide/", difficulty: "Easy", note: "Run a test suite." },
      ],
    },
    {
      id: "react-typescript",
      name: "TypeScript with React",
      about: "Typing props, state, events, refs, context and custom hooks.",
      after: ["react-context", "react-refs"],
      practice: [
        { key: "p:react-ts-learn", title: "Using TypeScript", url: `${L}typescript`, difficulty: "Easy", note: "Type props and hooks." },
        { key: "p:react-ts-cheatsheet", title: "React TypeScript Cheatsheet", url: "https://react-typescript-cheatsheet.netlify.app/docs/basic/setup", difficulty: "Medium", note: "Look up typing patterns as you build." },
      ],
    },
  ],
  lessons: REACT_LESSONS,
};
