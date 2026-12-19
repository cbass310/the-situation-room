/**
 * Terminal Mogul Core — Layer 5: Communications, Ticker & Briefing Feed Engine
 * Pure TypeScript priority cable feed, alert queue, and scrolling ticker state.
 */

export type CommsPriority = 'ROUTINE' | 'INTEL' | 'PRIORITY' | 'FLASH' | 'FLASHPOINT';

export type CommsCategory =
  | 'OPS'
  | 'INTEL'
  | 'POLITICS'
  | 'DIPLOMACY'
  | 'MEDIA'
  | 'BUDGET'
  | 'FLASHPOINT';

export interface CommsMessage {
  id: string;
  week: number;
  stamp: string;
  priority: CommsPriority;
  category: CommsCategory;
  source: string;
  headline: string;
  detail?: string;
  unread: boolean;
}

export interface CommsFeedState {
  messages: CommsMessage[];
  maxMessages: number;
  seq: number;
}

export function createCommsFeedState(maxMessages = 80): CommsFeedState {
  return {
    messages: [],
    maxMessages,
    seq: 1,
  };
}

export function pushCommsMessage(
  state: CommsFeedState,
  input: Omit<CommsMessage, 'id' | 'unread'>
): CommsFeedState {
  // Prevent consecutive duplicate headlines
  if (state.messages.length > 0 && state.messages[0].headline === input.headline) {
    return state;
  }

  const nextMsg: CommsMessage = {
    ...input,
    id: `comms-${state.seq}`,
    unread: true,
  };

  return {
    ...state,
    messages: [nextMsg, ...state.messages].slice(0, state.maxMessages),
    seq: state.seq + 1,
  };
}

export function pushCommsBatch(
  state: CommsFeedState,
  inputs: Array<Omit<CommsMessage, 'id' | 'unread'>>
): CommsFeedState {
  return inputs.reduce((acc, item) => pushCommsMessage(acc, item), state);
}

export function markAllCommsRead(state: CommsFeedState): CommsFeedState {
  return {
    ...state,
    messages: state.messages.map((m) => (m.unread ? { ...m, unread: false } : m)),
  };
}

export function getTickerMessages(state: CommsFeedState, limit = 16): CommsMessage[] {
  return state.messages.slice(0, limit);
}

export function countUnreadByPriority(
  state: CommsFeedState,
  priority?: CommsPriority
): number {
  return state.messages.filter(
    (m) => m.unread && (priority ? m.priority === priority : true)
  ).length;
}
