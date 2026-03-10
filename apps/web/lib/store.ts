import { create } from "zustand";

type WorkspaceState = {
  selectedRunId: string | null;
  selectedGoalId: string | null;
  setSelectedRunId: (runId: string | null) => void;
  setSelectedGoalId: (goalId: string | null) => void;
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  selectedRunId: null,
  selectedGoalId: null,
  setSelectedRunId: (runId) => set({ selectedRunId: runId }),
  setSelectedGoalId: (goalId) => set({ selectedGoalId: goalId })
}));
