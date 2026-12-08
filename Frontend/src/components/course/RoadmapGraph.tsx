import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { CourseModule } from "../../api/course.api";
import { colors } from "../../theme/colors";
import { nextStep, stepOf } from "./groupStats";

const WIDTH = 210;
const HEIGHT = 68;
const GAP_X = 70;
const GAP_Y = 28;

// Each group sits one column right of the furthest group it builds on. With
// no "learn first" links at all, the groups follow each other in order.
const layout = (modules: CourseModule[]) => {
  const ids = new Set(modules.map((m) => m.id));
  const linked = modules.some((m) => m.after.some((id) => ids.has(id)));
  const after = new Map(
    modules.map((m, i) => [
      m.id,
      linked ? m.after.filter((id) => ids.has(id)) : i > 0 ? [modules[i - 1].id] : [],
    ]),
  );
  const depth = new Map<string, number>();
  const depthOf = (id: string, seen = new Set<string>()): number => {
    if (depth.has(id)) return depth.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const d = Math.max(-1, ...(after.get(id) ?? []).map((p) => depthOf(p, seen))) + 1;
    depth.set(id, d);
    return d;
  };
  const rows = new Map<number, number>();
  const place = new Map<string, { x: number; y: number }>();
  for (const m of modules) {
    const column = depthOf(m.id);
    const row = rows.get(column) ?? 0;
    rows.set(column, row + 1);
    place.set(m.id, { x: column * (WIDTH + GAP_X), y: row * (HEIGHT + GAP_Y) });
  }
  return { after, place };
};

const STYLE = {
  Done: { background: colors.accent.DEFAULT, color: colors["on-accent"], border: `1px solid ${colors.accent.DEFAULT}` },
  "In progress": { background: colors.raised, color: colors.fg, border: `2px solid ${colors.accent.DEFAULT}` },
  "Not started": { background: colors.surface, color: colors.fg, border: `1px solid ${colors.control}` },
} as const;

type GroupData = { title: string; count: string; to: string; label: string };

// Each box is a real link, so it opens from the keyboard and reads as one.
function GroupNode({ data }: NodeProps<Node<GroupData>>) {
  return (
    <>
      <Handle type="target" position={Position.Left} isConnectable={false} className="!opacity-0" />
      <Link
        to={data.to}
        aria-label={data.label}
        className="flex h-full w-full flex-col items-center justify-center rounded-[9px] px-2 text-center text-inherit no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="font-semibold leading-tight">{data.title}</span>
        <span className="mt-0.5 font-mono text-xs opacity-80">{data.count}</span>
      </Link>
      <Handle type="source" position={Position.Right} isConnectable={false} className="!opacity-0" />
    </>
  );
}

const nodeTypes = { group: GroupNode };

// The course's groups as boxes joined by "learn this first" arrows. The
// arrows advise an order; every group can still be opened.
export default function RoadmapGraph({ modules }: { modules: CourseModule[] }) {
  const { nodes, edges } = useMemo(() => {
    const { after, place } = layout(modules);
    const done = new Set(modules.filter((m) => stepOf(m).status === "Done").map((m) => m.id));
    const nodes: Node[] = modules.map((m) => {
      const stats = stepOf(m);
      const waiting = stats.status === "Not started" && (after.get(m.id) ?? []).some((id) => !done.has(id));
      return {
        id: m.id,
        type: "group",
        position: place.get(m.id)!,
        data: {
          title: m.title,
          count: `${stats.workDone}/${stats.work.length}`,
          to: `groups/${m.id}?step=${nextStep(stats)}`,
          label: `${m.title}, ${stats.status.toLowerCase()}, ${stats.workDone} of ${stats.work.length} ${stats.noun} done${waiting ? ", earlier groups not finished" : ""}`,
        },
        focusable: false,
        draggable: false,
        connectable: false,
        // Arrows run left to right, from what comes first.
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        style: {
          ...STYLE[stats.status],
          ...(waiting ? { border: `1px dashed ${colors.control}`, background: colors.page } : {}),
          width: WIDTH,
          minHeight: HEIGHT,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          fontSize: 14,
          padding: 0,
        },
      };
    });
    const edges: Edge[] = modules.flatMap((m) =>
      (after.get(m.id) ?? []).map((from) => ({
        id: `${from}-${m.id}`,
        source: from,
        target: m.id,
        type: "smoothstep",
        style: { stroke: colors.control, strokeWidth: 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: colors.control },
      })),
    );
    return { nodes, edges };
  }, [modules]);

  const columns = Math.max(...nodes.map((n) => n.position.x), 0) / (WIDTH + GAP_X) + 1;
  const height = Math.min(620, Math.max(360, Math.max(...nodes.map((n) => n.position.y), 0) + HEIGHT + 140));

  return (
    <div
      className="overflow-hidden rounded-xl border bg-surface"
      style={{ height }}
      role="group"
      aria-label={`Roadmap graph, ${modules.length} groups in ${columns} steps`}
    >
      <ReactFlow
        nodeTypes={nodeTypes}
        nodes={nodes}
        edges={edges}
        fitView
        // Readable first: a wide course is panned rather than shrunk to fit.
        fitViewOptions={{ padding: 0.1, minZoom: 0.75, nodes: nodes.slice(0, 6).map((n) => ({ id: n.id })) }}
        minZoom={0.3}
        maxZoom={1.5}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        edgesFocusable={false}
        proOptions={{ hideAttribution: false }}
        colorMode="dark"
      >
        <Background color={colors.line} gap={24} />
        <Controls
          showInteractive={false}
          className="!shadow-none [&_button]:!h-11 [&_button]:!w-11 [&_button]:!border-line [&_button]:!bg-raised [&_button]:!fill-fg [&_button:hover]:!bg-surface"
        />
      </ReactFlow>
    </div>
  );
}
