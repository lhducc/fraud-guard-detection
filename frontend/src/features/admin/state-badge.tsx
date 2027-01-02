import { Status } from "@/components/workspace/parts";
import { states, type State } from "./cases";

export const StateBadge = ({ state }: { state: State }) => (
  <Status {...states[state]} />
);
