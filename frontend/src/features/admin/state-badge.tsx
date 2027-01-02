import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { states, type State } from "./cases";

export function Status({ label, dot }: { label: string; dot: string }) {
  return (
    <Badge variant="outline" className="gap-1.5 text-muted-foreground">
      <i className={cn("size-2 rounded-full", dot)} />
      {label}
    </Badge>
  );
}
export const StateBadge = ({ state }: { state: State }) => (
  <Status {...states[state]} />
);
