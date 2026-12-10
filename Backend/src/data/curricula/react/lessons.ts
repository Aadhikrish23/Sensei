import type { Lesson } from "../lesson.types.js";

// One lesson and quiz per React group, written for Sensei.

export const REACT_LESSONS: Record<string, Lesson> = {
  "react-jsx": {
    title: "JSX and components",
    minutes: 8,
    intro:
      "A React component is a plain JavaScript function that returns a description of the UI. JSX is the syntax that makes that description look like HTML.",
    blocks: [
      { t: "h", text: "A component is a function" },
      {
        t: "p",
        text: "Name it with a capital letter, return JSX, and use it like a tag. React calls the function whenever it needs to know what this part of the screen should look like.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'function Badge() {\n  const name = "Ada";\n  return (\n    <span className="badge">\n      Hello, {name.toUpperCase()}\n    </span>\n  );\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Badge />\n      <Badge />\n    </main>\n  );\n}',
      },
      { t: "h", text: "Rules JSX adds on top of HTML" },
      {
        t: "list",
        items: [
          "Return one root element. Wrap siblings in a <>...</> fragment if you need no extra DOM node.",
          "Close every tag, including <img /> and <br />.",
          "Attributes are camelCase: className, htmlFor, onClick, tabIndex.",
          "Curly braces open a window to JavaScript: any expression works, statements such as if or for do not.",
          "style takes an object: style={{ color: 'red' }} is braces around an object literal.",
        ],
      },
      { t: "h", text: "Why the capital letter matters" },
      {
        t: "p",
        text: "<badge /> is treated as an HTML tag named badge. <Badge /> is treated as your component. Lower case means built-in element; upper case means a variable in scope.",
      },
      {
        t: "cards",
        items: [
          { title: "Define at top level", text: "Never declare a component inside another component: it becomes a new type on every render and loses its state." },
          { title: "Keep it pure", text: "Given the same inputs, return the same JSX. Do not change outside variables while rendering." },
          { title: "Compose", text: "Build big screens from small components, the way you build functions from functions." },
        ],
      },
    ],
    quiz: [
      {
        q: "Which is a valid way to render two sibling paragraphs from a component?",
        options: ["return <p>A</p><p>B</p>;", "return <><p>A</p><p>B</p></>;", "return [<p>A</p> <p>B</p>];", "return '<p>A</p><p>B</p>';"],
        answer: 1,
        why: "JSX must return a single root; a fragment groups siblings without adding a DOM node.",
      },
      {
        q: "What does <profile /> (lower case) render?",
        options: ["Your Profile component", "An HTML element called profile", "An error at build time always", "Nothing"],
        answer: 1,
        why: "Lower-case tags are treated as built-in elements, so you need a capital letter for components.",
      },
      {
        q: "Which can go inside JSX curly braces?",
        options: ["An if statement", "A for loop", "An expression such as a ternary", "A function declaration with a name"],
        answer: 2,
        why: "Braces accept expressions only; use ternaries, && or values computed before the return.",
      },
      {
        q: "Why should you not define a component inside another component?",
        options: ["It is a syntax error", "It is recreated each render, so its state resets", "The inner component cannot receive any props from the outer one", "It runs on the server only"],
        answer: 1,
        why: "A new function each render is a new component type to React, so it remounts and loses state.",
      },
    ],
  },

  "react-props": {
    title: "Props and conditional rendering",
    minutes: 8,
    intro:
      "Props are the arguments of a component. A parent decides them, the child reads them, and the child never changes them.",
    blocks: [
      { t: "h", text: "Reading props" },
      {
        t: "p",
        text: "React passes one object to your component. Destructure it in the parameter list, and give defaults for optional values.",
      },
      {
        t: "code",
        lang: "javascript",
        text: 'function Avatar({ name, size = 48 }) {\n  return <img alt={name} width={size} height={size} src={`/avatars/${name}.png`} />;\n}\n\nfunction Card({ children }) {\n  return <div className="card">{children}</div>;\n}\n\n<Card>\n  <Avatar name="lin" />\n</Card>',
      },
      { t: "h", text: "children" },
      {
        t: "p",
        text: "Whatever you nest between a component's tags arrives as the children prop. This lets you build wrappers such as cards, dialogs and layouts that do not need to know what they hold.",
      },
      { t: "h", text: "Showing things conditionally" },
      {
        t: "table",
        caption: "Three common patterns",
        head: ["Pattern", "Use when", "Watch out"],
        rows: [
          ["if (...) return ...", "Whole output differs", "Early returns keep JSX flat"],
          ["cond ? <A /> : <B />", "Pick one of two", "Nest sparingly"],
          ["cond && <A />", "Show or nothing", "A 0 on the left renders 0"],
        ],
      },
      {
        t: "code",
        lang: "javascript",
        text: "// Bug: shows 0 when there are no messages\n{count && <Badge count={count} />}\n// Fix: make the left side a boolean\n{count > 0 && <Badge count={count} />}",
      },
      { t: "h", text: "Props are read-only" },
      {
        t: "p",
        text: "If a child needs a value to change over time, that value is state, owned somewhere. The child can ask for a change by calling a function the parent passed down.",
      },
    ],
    quiz: [
      {
        q: "How does a component receive the elements nested between its tags?",
        options: ["props.content", "props.children", "this.slots", "useChildren()"],
        answer: 1,
        why: "Nested JSX is passed as the children prop.",
      },
      {
        q: "count is 0. What does {count && <Badge />} render?",
        options: ["Nothing", "The Badge", "The text 0", "An error"],
        answer: 2,
        why: "&& returns the left operand when it is falsy, and React renders the number 0.",
      },
      {
        q: "A child wants to change a value it got as a prop. What should happen?",
        options: ["The child should assign the new value to props and call render again", "Call a callback the parent passed so the owner updates it", "Copy it to a global", "Use document.querySelector"],
        answer: 1,
        why: "Props are read-only; the owner of the state changes it, often via a callback prop.",
      },
      {
        q: "How do you give an optional prop size a default of 48?",
        options: ["function A({ size = 48 })", "function A({ size: 48 })", "A.size = 48", "props.size ||= 48 inside JSX"],
        answer: 0,
        why: "A destructuring default sets the value when the prop is undefined.",
      },
    ],
  },

  "react-state": {
    title: "State",
    minutes: 10,
    intro:
      "State is a component's memory between renders. Setting it asks React to render again with the new value.",
    blocks: [
      { t: "h", text: "useState" },
      {
        t: "code",
        lang: "javascript",
        text: "import { useState } from 'react';\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;\n}",
      },
      {
        t: "p",
        text: "A local variable would reset every time the function runs, and changing it would not cause a render. useState solves both: React keeps the value and re-renders when you call the setter.",
      },
      { t: "h", text: "State is a snapshot" },
      {
        t: "p",
        text: "During one render, count is a fixed number. Calling setCount does not change the variable you are holding; it schedules the next render. So three calls of setCount(count + 1) in one click all compute 0 + 1.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "// Adds 1, not 3\nsetCount(count + 1);\nsetCount(count + 1);\nsetCount(count + 1);\n\n// Adds 3: each updater gets the latest queued value\nsetCount(c => c + 1);\nsetCount(c => c + 1);\nsetCount(c => c + 1);",
      },
      { t: "h", text: "Objects and arrays: replace, do not mutate" },
      {
        t: "p",
        text: "React compares the old and new value by reference. If you push into the same array, it looks unchanged. Make a new copy instead.",
      },
      {
        t: "table",
        caption: "Immutable updates",
        head: ["Goal", "Avoid", "Prefer"],
        rows: [
          ["Add item", "arr.push(x)", "[...arr, x]"],
          ["Remove item", "arr.splice(i, 1)", "arr.filter(t => t.id !== id)"],
          ["Change item", "arr[i].done = true", "arr.map(t => t.id === id ? { ...t, done: true } : t)"],
          ["Change field", "obj.name = n", "{ ...obj, name: n }"],
        ],
      },
      {
        t: "cards",
        items: [
          { title: "Hooks at the top", text: "Call useState only at the top level of a component, never in loops or conditions." },
          { title: "State is private", text: "Two copies of the same component each have their own state." },
        ],
      },
    ],
    quiz: [
      {
        q: "count is 0. A click runs setCount(count + 1) three times. What is count on the next render?",
        options: ["0", "1", "3", "It throws"],
        answer: 1,
        why: "Each call reads the same snapshot 0, so all three ask for 1.",
      },
      {
        q: "How do you make three increments in one handler add 3?",
        options: ["Use setCount(c => c + 1) three times", "Await each setCount(count + 1) in turn", "Use count++ ", "Call forceUpdate"],
        answer: 0,
        why: "Updater functions receive the latest queued value, so they chain.",
      },
      {
        q: "Why does todos.push(item); setTodos(todos) often fail to update the screen?",
        options: ["push is slow", "It is the same array reference, so React sees no change", "setTodos needs a string", "push returns a new array that React has not been told to keep"],
        answer: 1,
        why: "React compares by reference; mutate-and-set passes the same object back.",
      },
      {
        q: "Which correctly sets done on the item with id 7?",
        options: ["todos[7].done = true", "setTodos(todos.map(t => t.id === 7 ? { ...t, done: true } : t))", "setTodos(todos.find(t => t.id === 7))", "todos.done = true"],
        answer: 1,
        why: "map returns a new array with a new object for the changed item.",
      },
      {
        q: "Where may useState be called?",
        options: ["Inside an if block", "Inside a loop", "At the top level of a component or custom hook", "Anywhere in the file, as long as a component later reads it"],
        answer: 2,
        why: "React matches hooks by call order, so it must be the same every render.",
      },
    ],
  },

  "react-events": {
    title: "Events",
    minutes: 7,
    intro:
      "Event handlers are functions you pass to JSX. They are where side effects such as setting state usually belong.",
    blocks: [
      { t: "h", text: "Pass a function, do not call it" },
      {
        t: "code",
        lang: "javascript",
        text: "<button onClick={handleClick}>OK</button>        // right\n<button onClick={() => remove(id)}>Delete</button>  // right, with an argument\n<button onClick={handleClick()}>OK</button>      // wrong: runs during render",
      },
      {
        t: "p",
        text: "onClick={handleClick()} calls the function while rendering and passes its result. If it sets state, you get an infinite render loop.",
      },
      { t: "h", text: "Handlers as props" },
      {
        t: "p",
        text: "A reusable Button should not know what clicking it means. Let the parent pass onClick, or a more specific name such as onSave. By convention, props that take handlers start with on, and the functions start with handle.",
      },
      { t: "h", text: "Propagation and defaults" },
      {
        t: "list",
        items: [
          "Events bubble up: a click on a button inside a clickable card fires both handlers.",
          "e.stopPropagation() stops the event reaching parent handlers.",
          "e.preventDefault() stops the browser's own action, such as a form submit reloading the page.",
          "onScroll is the exception that does not bubble in React.",
        ],
      },
      {
        t: "code",
        lang: "javascript",
        text: "function Signup() {\n  function handleSubmit(e) {\n    e.preventDefault();\n    const data = new FormData(e.currentTarget);\n    console.log(data.get('email'));\n  }\n  return (\n    <form onSubmit={handleSubmit}>\n      <input name=\"email\" />\n      <button>Send</button>\n    </form>\n  );\n}",
      },
    ],
    quiz: [
      {
        q: "What is wrong with onClick={save()}?",
        options: ["Nothing", "save runs during render instead of on click", "save gets no event", "save only receives the click event on the second click"],
        answer: 1,
        why: "The parentheses call the function immediately; pass save or () => save().",
      },
      {
        q: "A form reloads the page on submit. What fixes it?",
        options: ["e.stopPropagation()", "e.preventDefault()", "return false from JSX", "Use onClick on the form"],
        answer: 1,
        why: "preventDefault cancels the browser's default submit behaviour.",
      },
      {
        q: "A delete button inside a clickable row triggers the row's handler too. Why?",
        options: ["React bug", "The click event bubbles up to the parent", "The rows are missing keys, so React clicks both", "State is stale"],
        answer: 1,
        why: "Events propagate to ancestors unless stopPropagation is called.",
      },
      {
        q: "Which prop name follows the convention for a handler passed to a Toolbar?",
        options: ["handlePlay", "onPlay", "playClick()", "clickHandlerProp"],
        answer: 1,
        why: "Props start with on; your implementations are usually named handle....",
      },
    ],
  },

  "react-lists": {
    title: "Lists and keys",
    minutes: 8,
    intro:
      "Render collections with map, and give each item a key so React can tell which item is which between renders.",
    blocks: [
      {
        t: "code",
        lang: "javascript",
        text: "function TodoList({ todos }) {\n  return (\n    <ul>\n      {todos\n        .filter(t => !t.done)\n        .map(t => <li key={t.id}>{t.text}</li>)}\n    </ul>\n  );\n}",
      },
      { t: "h", text: "What a key does" },
      {
        t: "p",
        text: "A key is a name for an item among its siblings. When the list changes, React matches old and new items by key, so each item keeps its own state and DOM node even if it moves.",
      },
      {
        t: "table",
        caption: "Choosing a key",
        head: ["Source", "Good?", "Why"],
        rows: [
          ["Database id", "Yes", "Stable and unique"],
          ["crypto.randomUUID() when the item is created", "Yes", "Stored with the item"],
          ["Array index", "Only for static lists", "Breaks when items are inserted, removed or reordered"],
          ["Math.random() in render", "No", "A new key every render remounts every item"],
        ],
      },
      { t: "h", text: "Keys reset state on purpose" },
      {
        t: "p",
        text: "State belongs to a position in the tree. Same component in the same place keeps its state. Changing its key tells React it is a different thing, so it starts fresh. That is handy for a form that should clear when you switch to another contact.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "<ChatInput key={contact.id} contact={contact} />",
      },
    ],
    quiz: [
      {
        q: "Why is the array index a risky key for a list users can reorder?",
        options: ["Indexes are strings", "Items shift index, so state sticks to the wrong item", "React forbids it", "React has to recompute every index on each render, which is slow"],
        answer: 1,
        why: "After reordering, index 0 is a different item, but React thinks it is the same one.",
      },
      {
        q: "What happens if you use Math.random() as the key during render?",
        options: ["Nothing special", "Every item remounts each render and loses state", "Keys are ignored", "React reuses every item, so none of them ever update again"],
        answer: 1,
        why: "Keys that change every render make React treat every item as new.",
      },
      {
        q: "How do you clear a form's state when the selected contact changes?",
        options: ["Give the form key={contact.id}", "Call useState again", "Reload the page", "Use an index key"],
        answer: 0,
        why: "A new key means a new component instance with fresh state.",
      },
      {
        q: "Keys must be unique among…",
        options: ["The whole app", "Siblings in the same list", "All components of that type", "The current page"],
        answer: 1,
        why: "Keys only need to be unique among siblings.",
      },
    ],
  },

  "react-forms": {
    title: "Forms and sharing state",
    minutes: 10,
    intro:
      "A form is mostly state: what the user typed and what phase the form is in. When two components need the same state, move it up to their parent.",
    blocks: [
      { t: "h", text: "Controlled inputs" },
      {
        t: "code",
        lang: "javascript",
        text: "function NameForm({ onSave }) {\n  const [name, setName] = useState('');\n  const [status, setStatus] = useState('typing'); // 'typing' | 'sending' | 'sent'\n\n  async function handleSubmit(e) {\n    e.preventDefault();\n    setStatus('sending');\n    await onSave(name);\n    setStatus('sent');\n  }\n\n  if (status === 'sent') return <p>Saved.</p>;\n  return (\n    <form onSubmit={handleSubmit}>\n      <input value={name} onChange={e => setName(e.target.value)} />\n      <button disabled={!name || status === 'sending'}>Save</button>\n    </form>\n  );\n}",
      },
      {
        t: "p",
        text: "value plus onChange makes React the single source of truth for the input. You can validate, transform or reset it from code.",
      },
      { t: "h", text: "One status, not many booleans" },
      {
        t: "p",
        text: "isSending, isSent and isError as three booleans allow impossible mixes such as sending and sent at once. One status value with a few named states cannot contradict itself.",
      },
      { t: "h", text: "Do not store what you can compute" },
      {
        t: "list",
        items: [
          "fullName from firstName and lastName: compute it while rendering.",
          "The selected item: store its id, not a copy of the object.",
          "A prop copied into state stops following the prop. Use the prop directly.",
        ],
      },
      { t: "h", text: "Lifting state up" },
      {
        t: "p",
        text: "Two panels where only one may be open at a time cannot each own an isOpen flag. Move activeIndex to the common parent, pass isActive and onShow down. The parent now controls them.",
      },
      {
        t: "code",
        lang: "javascript",
        text: "function Accordion() {\n  const [active, setActive] = useState(0);\n  return (\n    <>\n      <Panel title=\"About\" isActive={active === 0} onShow={() => setActive(0)} />\n      <Panel title=\"Price\" isActive={active === 1} onShow={() => setActive(1)} />\n    </>\n  );\n}",
      },
    ],
    quiz: [
      {
        q: "What makes an input controlled?",
        options: ["A ref on it", "Passing value from state and updating it in onChange", "Giving it a defaultValue and reading it with a ref on submit", "Setting defaultValue"],
        answer: 1,
        why: "React state holds the value and onChange updates it.",
      },
      {
        q: "Why prefer one status value over isSending and isSent booleans?",
        options: ["Booleans are slow", "It rules out impossible combinations", "React needs strings", "Changing one string never causes a re-render"],
        answer: 1,
        why: "A single status cannot be in two states at once.",
      },
      {
        q: "Two siblings must stay in sync. Where should the shared state live?",
        options: ["In both, synced by an effect", "In their closest common parent", "In a global variable", "In the first sibling"],
        answer: 1,
        why: "Lifting state up gives one owner and passes it down as props.",
      },
      {
        q: "fullName is always firstName + ' ' + lastName. How should you hold it?",
        options: ["Separate state updated in an effect", "Compute it during render", "In a ref", "In localStorage"],
        answer: 1,
        why: "Derived values should be calculated, not stored, so they cannot go stale.",
      },
    ],
  },

  "react-effects": {
    title: "Effects",
    minutes: 10,
    intro:
      "An effect runs after React updates the screen, to keep your component in sync with something outside React: a network connection, a timer, a browser API.",
    blocks: [
      {
        t: "code",
        lang: "javascript",
        text: "useEffect(() => {\n  const conn = createConnection(roomId);\n  conn.connect();\n  return () => conn.disconnect(); // cleanup\n}, [roomId]);",
      },
      { t: "h", text: "Dependencies" },
      {
        t: "table",
        caption: "The second argument",
        head: ["Deps", "Runs after"],
        rows: [
          ["none", "Every render"],
          ["[]", "Mount only (plus the dev double-run)"],
          ["[roomId]", "Mount, and whenever roomId changed"],
        ],
      },
      {
        t: "p",
        text: "List every reactive value the effect reads: props, state and anything computed from them. The lint rule tells you what is missing. Do not silence it; restructure the code instead.",
      },
      { t: "h", text: "Cleanup" },
      {
        t: "p",
        text: "React runs the cleanup before the effect runs again and when the component leaves the screen. In development Strict Mode, React mounts, cleans up and mounts again on purpose, so a missing cleanup shows up early.",
      },
      { t: "h", text: "When you do not need an effect" },
      {
        t: "cards",
        items: [
          { title: "Derived data", text: "Filtering a list from props? Compute it during render." },
          { title: "User actions", text: "Sending a request because a button was clicked belongs in the click handler." },
          { title: "Resetting state on a prop change", text: "Use a key instead of an effect that sets state." },
        ],
      },
    ],
    quiz: [
      {
        q: "When does an effect with deps [] run?",
        options: ["Every render", "After the first render (mount) only", "Never", "Before every render of the component"],
        answer: 1,
        why: "An empty list means nothing reactive can change, so it runs after mount (twice in dev Strict Mode).",
      },
      {
        q: "What is the cleanup function for?",
        options: ["Freeing JSX", "Undoing the effect before it re-runs or the component unmounts", "Resetting the component's state to its first values after each render", "Catching errors"],
        answer: 1,
        why: "Cleanup disconnects, clears timers or unsubscribes.",
      },
      {
        q: "Your effect reads roomId but deps are []. What bug follows?",
        options: ["None", "It stays connected to the old room when roomId changes", "The effect runs again on every render in an endless loop", "Syntax error"],
        answer: 1,
        why: "Without roomId in deps the effect never re-syncs.",
      },
      {
        q: "A POST should happen when the user clicks Buy. Where should it go?",
        options: ["In an effect watching a flag", "In the click handler", "In render", "In a ref"],
        answer: 1,
        why: "Code caused by a specific interaction belongs in its event handler.",
      },
      {
        q: "Why does an effect run twice in development?",
        options: ["The dependency list is wrong, so React retries it", "Strict Mode remounts to expose missing cleanup", "Deps are wrong", "Hot reload"],
        answer: 1,
        why: "The extra mount-cleanup-mount cycle checks that cleanup works.",
      },
    ],
  },

  "react-refs": {
    title: "Refs",
    minutes: 7,
    intro:
      "A ref is a box React keeps for you across renders. Changing it does not cause a render, which makes it right for values the screen does not show and for DOM nodes.",
    blocks: [
      {
        t: "code",
        lang: "javascript",
        text: "function Stopwatch() {\n  const [now, setNow] = useState(null);\n  const [start, setStart] = useState(null);\n  const timer = useRef(null);\n\n  function handleStart() {\n    setStart(Date.now());\n    setNow(Date.now());\n    clearInterval(timer.current);\n    timer.current = setInterval(() => setNow(Date.now()), 10);\n  }\n  function handleStop() {\n    clearInterval(timer.current);\n  }\n  const seconds = start && now ? (now - start) / 1000 : 0;\n  return <p>{seconds.toFixed(2)}s <button onClick={handleStart}>Start</button><button onClick={handleStop}>Stop</button></p>;\n}",
      },
      {
        t: "table",
        caption: "State or ref?",
        head: ["Compare", "State", "Ref"],
        rows: [
          ["Change causes render", "Yes", "No"],
          ["Read during render", "Yes", "Avoid"],
          ["Typical use", "What the user sees", "Timer ids, DOM nodes, previous values"],
        ],
      },
      { t: "h", text: "Reaching the DOM" },
      {
        t: "code",
        lang: "javascript",
        text: "const inputRef = useRef(null);\n// ...\n<input ref={inputRef} />\n<button onClick={() => inputRef.current.focus()}>Edit</button>",
      },
      {
        t: "p",
        text: "React sets ref.current to the node after it is added to the page and back to null when it is removed. Use DOM refs for focus, scrolling, measuring and third-party widgets; do not use them to change what React manages.",
      },
    ],
    quiz: [
      {
        q: "What happens when you set ref.current = 5?",
        options: ["The component re-renders", "The value is stored; no re-render", "It throws", "The ref is reset next render"],
        answer: 1,
        why: "Refs are mutable boxes that React does not watch.",
      },
      {
        q: "Where should an interval id be kept so Stop can clear it?",
        options: ["A local variable", "A ref", "A prop", "Inside JSX"],
        answer: 1,
        why: "It must survive renders but need not be shown, which is what refs are for.",
      },
      {
        q: "When is a DOM ref's current set to the node?",
        options: ["During render", "After React attaches the node to the page", "While the component function is still running", "Only on click"],
        answer: 1,
        why: "React fills the ref during commit, after the DOM is updated.",
      },
      {
        q: "Which is a good use of a DOM ref?",
        options: ["Changing a list React renders", "Focusing an input", "Storing the current user name shown on screen", "Replacing props"],
        answer: 1,
        why: "Focus is a browser API outside React's rendering model.",
      },
    ],
  },

  "react-context": {
    title: "Context and reducers",
    minutes: 10,
    intro:
      "useReducer puts all ways state can change into one function. Context lets any component below a provider read a value without passing it through every level.",
    blocks: [
      { t: "h", text: "A reducer" },
      {
        t: "code",
        lang: "javascript",
        text: "function tasksReducer(tasks, action) {\n  switch (action.type) {\n    case 'added':\n      return [...tasks, { id: action.id, text: action.text, done: false }];\n    case 'toggled':\n      return tasks.map(t => (t.id === action.id ? { ...t, done: !t.done } : t));\n    case 'deleted':\n      return tasks.filter(t => t.id !== action.id);\n    default:\n      throw new Error('Unknown action ' + action.type);\n  }\n}\n\nconst [tasks, dispatch] = useReducer(tasksReducer, []);\ndispatch({ type: 'added', id: 3, text: 'Write tests' });",
      },
      {
        t: "p",
        text: "Handlers now say what happened; the reducer decides how state changes. Reducers must be pure, which makes them easy to test on their own.",
      },
      { t: "h", text: "Context" },
      {
        t: "code",
        lang: "javascript",
        text: "const ThemeContext = createContext('light');\n\nfunction App() {\n  const [theme, setTheme] = useState('dark');\n  return (\n    <ThemeContext value={theme}>\n      <Page />\n    </ThemeContext>\n  );\n}\n\nfunction Button() {\n  const theme = useContext(ThemeContext);\n  return <button className={theme}>OK</button>;\n}",
      },
      {
        t: "p",
        text: "React 19 lets you render the context itself as the provider; older code writes ThemeContext.Provider. A component reads the value from the nearest provider above it, or the default if there is none.",
      },
      {
        t: "cards",
        items: [
          { title: "Try props first", text: "Passing a few levels is fine and keeps data flow obvious." },
          { title: "Good fits", text: "Theme, signed-in user, locale, a reducer's state and dispatch." },
          { title: "Cost", text: "Every reader re-renders when the value changes." },
        ],
      },
    ],
    quiz: [
      {
        q: "What does a reducer receive?",
        options: ["Props and state", "The current state and an action", "Only an action", "A dispatch function"],
        answer: 1,
        why: "(state, action) => nextState.",
      },
      {
        q: "useContext(C) with no provider above returns…",
        options: ["undefined always", "The default passed to createContext", "An error", "null"],
        answer: 1,
        why: "The default value is used when no provider is found.",
      },
      {
        q: "Which must a reducer avoid?",
        options: ["Returning a new array or object instead of changing the old one", "Side effects such as fetch or mutating state", "Switch statements", "Throwing on unknown actions"],
        answer: 1,
        why: "Reducers must be pure: same input, same output, no side effects.",
      },
      {
        q: "What re-renders when a context value changes?",
        options: ["Nothing", "Every component that reads that context", "Only the provider component and its direct children", "The whole app always"],
        answer: 1,
        why: "All consumers of that context re-render with the new value.",
      },
    ],
  },

  "react-custom-hooks": {
    title: "Custom hooks",
    minutes: 8,
    intro:
      "A custom hook is a function whose name starts with use and that calls other hooks. It shares stateful logic, not state itself.",
    blocks: [
      {
        t: "code",
        lang: "javascript",
        text: "function useOnlineStatus() {\n  const [online, setOnline] = useState(navigator.onLine);\n  useEffect(() => {\n    const up = () => setOnline(true);\n    const down = () => setOnline(false);\n    window.addEventListener('online', up);\n    window.addEventListener('offline', down);\n    return () => {\n      window.removeEventListener('online', up);\n      window.removeEventListener('offline', down);\n    };\n  }, []);\n  return online;\n}\n\nfunction SaveButton() {\n  const online = useOnlineStatus();\n  return <button disabled={!online}>{online ? 'Save' : 'Offline'}</button>;\n}",
      },
      { t: "h", text: "Each call has its own state" },
      {
        t: "p",
        text: "Two components calling useOnlineStatus each get their own useState and their own listeners. If you want one shared value, lift it or put it in context.",
      },
      { t: "h", text: "Rules of Hooks" },
      {
        t: "list",
        items: [
          "Call hooks only at the top level: not in loops, conditions or nested functions.",
          "Call hooks only from components or other hooks.",
          "Name the function useSomething so the linter can check it.",
          "A helper that calls no hooks should be a plain function without the use prefix.",
        ],
      },
      { t: "h", text: "Good hook boundaries" },
      {
        t: "p",
        text: "Name hooks by purpose, such as useChatRoom or useFormInput, rather than by mechanism, such as useMountEffect. The calling component should read like a description of what it needs.",
      },
    ],
    quiz: [
      {
        q: "Two components call useCounter(). Do they share the count?",
        options: ["Yes", "No, each call has its own state", "Yes, the hook keeps one count for everyone", "Only in production"],
        answer: 1,
        why: "Hooks share logic; every call creates its own state.",
      },
      {
        q: "What makes a function a custom hook?",
        options: ["It returns JSX and is rendered like a component", "Its name starts with use and it calls hooks", "It is exported", "It is async"],
        answer: 1,
        why: "The use prefix plus hook calls inside.",
      },
      {
        q: "Which breaks the Rules of Hooks?",
        options: ["useState at the top of a component", "if (open) { useEffect(...) }", "A hook calling another hook", "Calling a hook in a custom hook"],
        answer: 1,
        why: "Conditional hook calls change call order between renders.",
      },
      {
        q: "A helper formats dates and calls no hooks. Name it…",
        options: ["useFormatDate", "formatDate", "useDate", "HookFormatDate"],
        answer: 1,
        why: "Without hook calls it is a plain function and should not take the use prefix.",
      },
    ],
  },

  "react-routing": {
    title: "Routing",
    minutes: 8,
    intro:
      "A router maps the URL to which components render, so a single-page app can have bookmarkable pages and a working back button.",
    blocks: [
      {
        t: "code",
        lang: "javascript",
        text: "import { BrowserRouter, Routes, Route, Link, Outlet, useParams } from 'react-router';\n\nfunction Layout() {\n  return (\n    <>\n      <nav><Link to=\"/\">Home</Link> <Link to=\"/posts/1\">First post</Link></nav>\n      <Outlet />\n    </>\n  );\n}\n\nfunction Post() {\n  const { id } = useParams();\n  return <h1>Post {id}</h1>;\n}\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <Routes>\n        <Route element={<Layout />}>\n          <Route index element={<Home />} />\n          <Route path=\"posts/:id\" element={<Post />} />\n          <Route path=\"*\" element={<NotFound />} />\n        </Route>\n      </Routes>\n    </BrowserRouter>\n  );\n}",
      },
      { t: "h", text: "The pieces" },
      {
        t: "table",
        caption: "React Router in brief",
        head: ["Piece", "Job"],
        rows: [
          ["Route path", "Matches part of the URL; :id is a parameter"],
          ["Outlet", "Where a layout renders the matched child route"],
          ["Link", "Changes the URL without a full page reload"],
          ["useParams", "Reads :id values"],
          ["useNavigate", "Moves in code, for example after saving"],
        ],
      },
      {
        t: "p",
        text: "Use Link, not a plain anchor, for in-app navigation: an anchor reloads the page and throws away all state. Keep things like the current tab or a search filter in the URL when users should be able to share them.",
      },
      {
        t: "p",
        text: "Frameworks such as Next.js and React Router's framework mode route by files and can load data per route on the server; the ideas of nested layouts and params are the same.",
      },
    ],
    quiz: [
      {
        q: "In a route path posts/:id, how does Post read id?",
        options: ["props.id", "useParams()", "window.id", "useContext(Route)"],
        answer: 1,
        why: "useParams returns the URL parameters for the matched route.",
      },
      {
        q: "What does Outlet do in a layout route?",
        options: ["Renders the matched child route", "Exports the router", "Prevents navigation", "Fetches data"],
        answer: 0,
        why: "It marks where nested routes appear inside the layout.",
      },
      {
        q: "Why use Link instead of <a href> inside the app?",
        options: ["Styling", "It avoids a full reload, keeping app state", "Plain anchors cannot point at routes that React renders", "SEO only"],
        answer: 1,
        why: "Link updates history and renders the new route client-side.",
      },
      {
        q: "How do you go to /done after a save succeeds?",
        options: ["location.reload()", "Call navigate('/done') from useNavigate", "Render <Route path='/done'>", "Set state named url"],
        answer: 1,
        why: "useNavigate gives a function for programmatic navigation.",
      },
    ],
  },

  "react-data-fetching": {
    title: "Data fetching",
    minutes: 10,
    intro:
      "Loading data means handling three states, loading, error and success, and making sure an old response never overwrites a newer one.",
    blocks: [
      { t: "h", text: "Fetching in an effect, done right" },
      {
        t: "code",
        lang: "javascript",
        text: "function useUser(id) {\n  const [state, setState] = useState({ status: 'loading' });\n  useEffect(() => {\n    let ignore = false;\n    setState({ status: 'loading' });\n    fetch(`/api/users/${id}`)\n      .then(r => {\n        if (!r.ok) throw new Error(`HTTP ${r.status}`);\n        return r.json();\n      })\n      .then(user => { if (!ignore) setState({ status: 'ok', user }); })\n      .catch(error => { if (!ignore) setState({ status: 'error', error }); });\n    return () => { ignore = true; };\n  }, [id]);\n  return state;\n}",
      },
      {
        t: "p",
        text: "If id changes from 1 to 2 quickly, the reply for 1 might arrive last. The ignore flag, set by cleanup, drops replies that are no longer wanted. fetch does not reject on 404 or 500, so check r.ok yourself.",
      },
      { t: "h", text: "Why teams use a query library" },
      {
        t: "cards",
        items: [
          { title: "Caching", text: "Two components asking for the same user share one request and one cached answer." },
          { title: "Refetching", text: "Stale data is refreshed on focus or reconnect." },
          { title: "Mutations", text: "After a save, related queries are invalidated and reload." },
        ],
      },
      {
        t: "code",
        lang: "javascript",
        text: "const { data, isPending, error } = useQuery({\n  queryKey: ['user', id],\n  queryFn: () => fetch(`/api/users/${id}`).then(r => r.json()),\n});",
      },
      {
        t: "p",
        text: "Whatever you use, render all three states: a skeleton or spinner, a clear error with a retry, and the data.",
      },
    ],
    quiz: [
      {
        q: "What does the ignore flag in the cleanup prevent?",
        options: ["Double fetching", "A stale response overwriting newer data", "CORS errors", "The browser sending the same request twice in a row"],
        answer: 1,
        why: "It drops results from requests that were superseded.",
      },
      {
        q: "fetch returns a 500 response. What happens by default?",
        options: ["The promise rejects, so .catch receives the status", "The promise resolves; you must check r.ok", "React shows an error", "It retries"],
        answer: 1,
        why: "fetch only rejects on network failure.",
      },
      {
        q: "Why does a query library key requests, as in ['user', id]?",
        options: ["For logging", "To cache and share results per key", "For TypeScript", "To set headers"],
        answer: 1,
        why: "The key identifies cached data and triggers refetch when it changes.",
      },
      {
        q: "Which states should every fetched view handle?",
        options: ["Only success", "Loading, error and success", "Loading only", "Error only"],
        answer: 1,
        why: "Users need feedback while waiting and when something fails.",
      },
    ],
  },

  "react-performance": {
    title: "Performance and memoization",
    minutes: 9,
    intro:
      "React is fast by default. Measure first, then skip work only where a profile shows real cost.",
    blocks: [
      { t: "h", text: "Why a component renders" },
      {
        t: "list",
        items: [
          "Its own state changed.",
          "Its parent rendered (by default, children render too, even with equal props).",
          "A context it reads changed.",
        ],
      },
      { t: "h", text: "The three tools" },
      {
        t: "table",
        caption: "Memoization",
        head: ["Tool", "Caches", "Helps when"],
        rows: [
          ["memo(Component)", "The render result for equal props", "A child is slow and its props rarely change"],
          ["useMemo(fn, deps)", "A computed value", "The calculation is expensive, or an object must stay the same reference"],
          ["useCallback(fn, deps)", "A function", "It is passed to a memo child or used as an effect dependency"],
        ],
      },
      {
        t: "code",
        lang: "javascript",
        text: "const Chart = memo(function Chart({ points, onSelect }) { /* slow */ });\n\nfunction Dashboard({ rows, filter }) {\n  const points = useMemo(() => rows.filter(filter).map(toPoint), [rows, filter]);\n  const handleSelect = useCallback(p => console.log(p), []);\n  return <Chart points={points} onSelect={handleSelect} />;\n}",
      },
      {
        t: "p",
        text: "Without useMemo and useCallback, points and handleSelect would be new each render and memo would never skip. Memoization only works when every prop is stable.",
      },
      { t: "h", text: "Cheaper fixes first" },
      {
        t: "cards",
        items: [
          { title: "Move state down", text: "Keep fast-changing state in the small component that uses it." },
          { title: "Pass children", text: "Content passed as children does not re-render when the wrapper's state changes." },
          { title: "Profile", text: "Use the React DevTools Profiler to find what is actually slow." },
          { title: "Compiler", text: "React Compiler can add memoization automatically in supported setups." },
        ],
      },
    ],
    quiz: [
      {
        q: "A parent re-renders. By default, what happens to its children?",
        options: ["Nothing", "They re-render too", "Only children with state re-render", "They unmount"],
        answer: 1,
        why: "Rendering is recursive unless a child is memoized with equal props.",
      },
      {
        q: "A memo child still re-renders every time. Likely cause?",
        options: ["memo is broken", "A prop is a new object or function each render", "It has no key", "The child has no key, so memo cannot compare it"],
        answer: 1,
        why: "memo compares props shallowly; new references count as changes.",
      },
      {
        q: "useCallback(fn, deps) returns…",
        options: ["The result of fn", "The same fn reference until deps change", "A promise", "A memo component"],
        answer: 1,
        why: "It caches the function itself, not its return value.",
      },
      {
        q: "What should you do before adding memoization?",
        options: ["Wrap everything", "Measure with the Profiler", "Remove keys", "Switch to classes"],
        answer: 1,
        why: "Memoization has costs; apply it where measurements show a problem.",
      },
    ],
  },

  "react-testing": {
    title: "Testing",
    minutes: 9,
    intro:
      "Test components the way a user uses them: find things by their role or label, interact, and check what appears on screen.",
    blocks: [
      {
        t: "code",
        lang: "javascript",
        text: "import { render, screen } from '@testing-library/react';\nimport userEvent from '@testing-library/user-event';\nimport '@testing-library/jest-dom/vitest';\nimport { test, expect } from 'vitest';\nimport Counter from './Counter';\n\ntest('counts clicks', async () => {\n  const user = userEvent.setup();\n  render(<Counter />);\n  const button = screen.getByRole('button', { name: /clicked 0/i });\n  await user.click(button);\n  expect(screen.getByRole('button', { name: /clicked 1/i })).toBeInTheDocument();\n});",
      },
      { t: "h", text: "Picking queries" },
      {
        t: "table",
        caption: "Query variants",
        head: ["Variant", "If missing", "Use for"],
        rows: [
          ["getBy...", "Throws", "Things that must be there now"],
          ["queryBy...", "Returns null", "Asserting something is absent"],
          ["findBy...", "Rejects after waiting", "Things that appear after async work"],
        ],
      },
      {
        t: "p",
        text: "Prefer ByRole and ByLabelText: they match what users and screen readers see, so the test also checks accessibility. Reach for test ids only when nothing else fits.",
      },
      { t: "h", text: "What not to test" },
      {
        t: "list",
        items: [
          "Internal state values or which hooks were called.",
          "Exact class names, unless they are the behaviour.",
          "Third-party libraries themselves.",
          "Instead: what the user sees and what network calls go out, mocked at the boundary.",
        ],
      },
      {
        t: "p",
        text: "Mock the network, not your components. A fake fetch or a tool such as MSW lets a test cover loading, error and success without a server.",
      },
    ],
    quiz: [
      {
        q: "Text appears after a fetch resolves. Which query waits for it?",
        options: ["getByText", "queryByText", "findByText", "getAllByText"],
        answer: 2,
        why: "findBy queries return a promise that retries until a timeout.",
      },
      {
        q: "How do you assert an error message is NOT shown?",
        options: ["expect(getByText(...)).not.toBeInTheDocument(), which waits first", "expect(queryByText(...)).not.toBeInTheDocument()", "findByText then catch", "Skip it"],
        answer: 1,
        why: "queryBy returns null instead of throwing, so it suits absence checks.",
      },
      {
        q: "Which query is preferred for a Save button?",
        options: ["getByTestId('save')", "getByRole('button', { name: 'Save' })", "container.querySelector('.btn')", "getByClassName"],
        answer: 1,
        why: "Role queries match how users and assistive tech find elements.",
      },
      {
        q: "What should a component test usually avoid checking?",
        options: ["Visible text", "Internal state variables", "Calls to a mocked API", "Disabled buttons"],
        answer: 1,
        why: "Implementation details make tests brittle; test behaviour.",
      },
    ],
  },

  "react-typescript": {
    title: "TypeScript with React",
    minutes: 9,
    intro:
      "TypeScript catches wrong props, misspelled fields and missing cases before you run the app. Most React types are inferred; you add them at the edges.",
    blocks: [
      { t: "h", text: "Props" },
      {
        t: "code",
        lang: "typescript",
        text: "type ButtonProps = {\n  label: string;\n  variant?: 'primary' | 'ghost';\n  onClick: () => void;\n  children?: React.ReactNode;\n};\n\nfunction Button({ label, variant = 'primary', onClick }: ButtonProps) {\n  return <button className={variant} onClick={onClick}>{label}</button>;\n}",
      },
      { t: "h", text: "State, events and refs" },
      {
        t: "code",
        lang: "typescript",
        text: "const [user, setUser] = useState<User | null>(null);\nconst inputRef = useRef<HTMLInputElement>(null);\n\nfunction handleChange(e: React.ChangeEvent<HTMLInputElement>) {\n  setQuery(e.target.value);\n}",
      },
      {
        t: "p",
        text: "useState(0) infers number, so no annotation is needed. Annotate when the initial value does not show the full type, such as null now and a User later.",
      },
      { t: "h", text: "Unions model UI states" },
      {
        t: "code",
        lang: "typescript",
        text: "type Load<T> =\n  | { status: 'loading' }\n  | { status: 'error'; error: Error }\n  | { status: 'ok'; data: T };\n\nfunction View({ state }: { state: Load<User> }) {\n  switch (state.status) {\n    case 'loading': return <Spinner />;\n    case 'error': return <p>{state.error.message}</p>;\n    case 'ok': return <p>{state.data.name}</p>;\n  }\n}",
      },
      {
        t: "p",
        text: "Inside each case TypeScript narrows state, so state.data exists only where status is 'ok'. This is the type-level version of using one status instead of many booleans.",
      },
      {
        t: "cards",
        items: [
          { title: "Context", text: "createContext<Theme | null>(null) plus a hook that throws when null gives safe, non-null reads." },
          { title: "Extending HTML props", text: "React.ComponentProps<'button'> lets a wrapper accept every native button prop." },
        ],
      },
    ],
    quiz: [
      {
        q: "Which type fits a prop that can hold any renderable content?",
        options: ["string", "React.ReactNode", "HTMLElement", "object"],
        answer: 1,
        why: "ReactNode covers elements, strings, numbers, fragments, null and arrays of them.",
      },
      {
        q: "When should you write useState<User | null>(null)?",
        options: ["Always", "When the initial value does not show the full type", "Never", "Only for numbers"],
        answer: 1,
        why: "null alone would infer type null; the generic widens it.",
      },
      {
        q: "What is the type of e in an input's onChange handler?",
        options: ["Event", "React.ChangeEvent<HTMLInputElement>", "MouseEvent", "InputEvent<string>"],
        answer: 1,
        why: "React wraps events; ChangeEvent with the element type gives e.target.value.",
      },
      {
        q: "In switch (state.status) with a discriminated union, what does the 'ok' case know?",
        options: ["Nothing extra", "That state.data exists", "That state.error exists", "That state is any"],
        answer: 1,
        why: "TypeScript narrows the union by the status tag.",
      },
    ],
  },
};
