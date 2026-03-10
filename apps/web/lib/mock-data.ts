import type {
  ExecutionRun,
  Goal,
  ModelConfig,
  PlannerResult,
  Schedule
} from "@/lib/types";

export const plannerResult: PlannerResult = {
  plan: [
    {
      step_index: 0,
      description: "Research current gym and fitness website UI patterns.",
      tool_hint: "web_search",
      expected_output: "Visual moodboard and trend notes"
    },
    {
      step_index: 1,
      description: "Draft low-fidelity wireframes for desktop and mobile.",
      tool_hint: "figma",
      expected_output: "Wireframe screens"
    },
    {
      step_index: 2,
      description: "Define typography, color system, and component tokens.",
      tool_hint: "figma",
      expected_output: "Design system starter kit"
    },
    {
      step_index: 3,
      description: "Compose final Figma layout and export handoff notes.",
      tool_hint: "figma",
      expected_output: "Handoff-ready draft"
    }
  ],
  required_tools: ["web_search", "figma"],
  recommended_model: "gemini-2.5-pro",
  risk_level: "low"
};

export const sampleGoal: Goal = {
  id: "goal_9f8f8b3f",
  prompt: "Design UI for gym website with modern hero, pricing, and schedules.",
  status: "planned",
  planner: plannerResult,
  created_at: "2026-03-10T13:00:00Z",
  updated_at: "2026-03-10T13:00:00Z"
};

export const sampleRun: ExecutionRun = {
  id: "run_39be7c91",
  goal_id: sampleGoal.id,
  status: "running",
  model_used: "gemini-2.5-pro",
  current_step_index: 1,
  started_at: "2026-03-10T13:04:00Z",
  ended_at: null,
  created_at: "2026-03-10T13:04:00Z",
  steps: [
    {
      id: "step_1",
      run_id: "run_39be7c91",
      step_index: 0,
      description: "Research current gym and fitness website UI patterns.",
      created_at: "2026-03-10T13:04:00Z",
      updated_at: "2026-03-10T13:05:00Z",
      tool_used: "web_search",
      status: "completed",
      logs: "Analyzed 12 websites and grouped patterns by section."
    },
    {
      id: "step_2",
      run_id: "run_39be7c91",
      step_index: 1,
      description: "Draft low-fidelity wireframes for desktop and mobile.",
      created_at: "2026-03-10T13:04:00Z",
      updated_at: "2026-03-10T13:06:00Z",
      tool_used: "figma",
      status: "running",
      logs: "Creating hero and class schedule wireframes."
    },
    {
      id: "step_3",
      run_id: "run_39be7c91",
      step_index: 2,
      description: "Define typography, color system, and component tokens.",
      created_at: "2026-03-10T13:04:00Z",
      updated_at: "2026-03-10T13:04:00Z",
      tool_used: "figma",
      status: "queued",
      logs: ""
    },
    {
      id: "step_4",
      run_id: "run_39be7c91",
      step_index: 3,
      description: "Compose final Figma layout and export handoff notes.",
      created_at: "2026-03-10T13:04:00Z",
      updated_at: "2026-03-10T13:04:00Z",
      tool_used: "figma",
      status: "queued",
      logs: ""
    }
  ]
};

export const sampleModels: ModelConfig[] = [
  {
    id: "model_1",
    provider: "gemini",
    model_name: "gemini-2.5-pro",
    is_default: true,
    status: "active",
    created_at: "2026-03-10T10:05:00Z"
  },
  {
    id: "model_2",
    provider: "openai",
    model_name: "gpt-4.1",
    is_default: false,
    status: "inactive",
    created_at: "2026-03-10T10:06:00Z"
  }
];

export const sampleSchedules: Schedule[] = [
  {
    id: "sched_1",
    goal_id: sampleGoal.id,
    cron_expression: "0 9 * * MON-FRI",
    timezone: "Asia/Kolkata",
    status: "enabled",
    last_run_at: null,
    next_run_at: "2026-03-11T03:30:00Z",
    created_at: "2026-03-10T10:07:00Z",
    updated_at: "2026-03-10T10:07:00Z"
  }
];
