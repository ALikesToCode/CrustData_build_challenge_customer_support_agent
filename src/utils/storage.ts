import { v4 as uuidv4 } from 'uuid';
import { Message } from '@/types';

export interface ChatSession {
  id: string;
  name: string;
  messages: Message[];
  createdAt: number;
}

const STORAGE_KEY = 'chat_sessions';
const MESSAGE_COUNT_KEY = 'public_message_count';
const MESSAGE_COUNT_TIMESTAMP_KEY = 'public_message_count_timestamp';
const HOURS_WINDOW = 3;

export function createNewSession(): ChatSession {
  return {
    id: uuidv4(),
    name: 'New Chat',
    messages: [{
      role: 'assistant',
      content: `👋 Welcome! I'm your Crustdata API assistant. I can help you with:
- API usage questions
- Documentation clarification
- Best practices
- Troubleshooting

Feel free to ask any questions about the Crustdata APIs!`
    }],
    createdAt: Date.now(),
  };
}

export function getAllSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

export function saveSession(session: ChatSession) {
  const sessions = getAllSessions();
  const index = sessions.findIndex(s => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.push(session);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function deleteSession(sessionId: string) {
  const sessions = getAllSessions();
  const filtered = sessions.filter(s => s.id !== sessionId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function updateSessionName(sessionId: string, newName: string) {
  const sessions = getAllSessions();
  const session = sessions.find(s => s.id === sessionId);
  if (session) {
    session.name = newName;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }
}

// Rate limiting functions
export function getMessageCount(): number {
  if (typeof window === 'undefined') return 0;
  
  const timestamp = localStorage.getItem(MESSAGE_COUNT_TIMESTAMP_KEY);
  const lastUpdate = timestamp ? parseInt(timestamp) : 0;
  const now = Date.now();
  
  // Reset count if time window has passed
  if (now - lastUpdate > HOURS_WINDOW * 60 * 60 * 1000) {
    localStorage.setItem(MESSAGE_COUNT_KEY, '0');
    localStorage.setItem(MESSAGE_COUNT_TIMESTAMP_KEY, now.toString());
    return 0;
  }
  
  const count = localStorage.getItem(MESSAGE_COUNT_KEY);
  return count ? parseInt(count) : 0;
}

export function incrementMessageCount(): void {
  if (typeof window === 'undefined') return;
  
  const count = getMessageCount();
  localStorage.setItem(MESSAGE_COUNT_KEY, (count + 1).toString());
  
  // Update timestamp if not set
  if (!localStorage.getItem(MESSAGE_COUNT_TIMESTAMP_KEY)) {
    localStorage.setItem(MESSAGE_COUNT_TIMESTAMP_KEY, Date.now().toString());
  }
}

export function resetMessageCount(): void {
  if (typeof window === 'undefined') return;
  
  localStorage.setItem(MESSAGE_COUNT_KEY, '0');
  localStorage.setItem(MESSAGE_COUNT_TIMESTAMP_KEY, Date.now().toString());
} 