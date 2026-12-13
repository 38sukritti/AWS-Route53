export interface ConsoleRecordedAction {
  id: string;
  operation: string;
  type: "Write" | "Read";
  region: string;
  target: string;
  timestamp: string;
  cliCommand: string;
  sdkSnippet: string;
  cfnSnippet: string;
}

const MAX_RECORDED_ACTIONS = 50;
const ACTION_EVENT = "route53:console-action";

let actionHistory: ConsoleRecordedAction[] = [];

export function recordConsoleAction(
  action: Omit<ConsoleRecordedAction, "id" | "timestamp">
): ConsoleRecordedAction {
  const entry: ConsoleRecordedAction = {
    ...action,
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  actionHistory = [entry, ...actionHistory].slice(0, MAX_RECORDED_ACTIONS);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ACTION_EVENT, { detail: entry }));
  }
  return entry;
}

export function getRecordedConsoleActions(): ConsoleRecordedAction[] {
  return actionHistory;
}

export function clearRecordedConsoleActions(): void {
  actionHistory = [];
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ACTION_EVENT, { detail: null }));
  }
}

export function subscribeConsoleActions(
  listener: (actions: ConsoleRecordedAction[]) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener([...actionHistory]);
  window.addEventListener(ACTION_EVENT, handler);
  return () => window.removeEventListener(ACTION_EVENT, handler);
}
