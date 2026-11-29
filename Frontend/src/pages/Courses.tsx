import { GraduationCap } from "lucide-react";
import EmptyState from "../components/ui/EmptyState";

export default function Courses() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-samurai-text dark:text-ninja-text">
        Courses
      </h1>

      <EmptyState
        icon={GraduationCap}
        title="No courses yet"
        description="Course roadmaps are being built. For now, practise with a mock interview."
      />
    </div>
  );
}
