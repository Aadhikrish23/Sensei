import { ListTodo } from "lucide-react";
import EmptyState from "../components/ui/EmptyState";

export default function Backlog() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-samurai-text dark:text-ninja-text">
        Backlog
      </h1>

      <EmptyState
        icon={ListTodo}
        title="Nothing to revisit"
        description="Missed questions and weak topics will collect here. This is not switched on yet."
      />
    </div>
  );
}
