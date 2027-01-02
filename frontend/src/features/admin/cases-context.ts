import { createContext, useContext } from "react";
import type { ActionName, VerificationCase } from "./cases";

export type Cases = {
  cases: VerificationCase[];
  /** Resolves to false when the decision was not saved. */
  submit: (id: string, action: ActionName, reason: string) => boolean;
};
export const CasesContext = createContext<Cases>({
  cases: [],
  submit: () => false,
});
export const useCases = () => useContext(CasesContext);
