import { type LucideIcon } from "lucide-react";
import { muted, text } from "./styles";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
};

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-2 py-6">
      <Icon size={24} className={muted} aria-hidden="true" />
      <h3 className={`font-semibold ${text}`}>{title}</h3>
      <p className={`max-w-sm text-sm ${muted}`}>{description}</p>
      {action}
    </div>
  );
}
