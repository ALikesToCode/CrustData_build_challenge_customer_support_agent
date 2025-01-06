import { Message } from '@/types';

const CHAT_SESSIONS_KEY = 'crustdata_chat_sessions';

export interface ChatSession {
  id: string;
  name: string;
  messages: Message[];
  createdAt: string;
  lastUpdated: string;
}

export function createNewSession(): ChatSession {
  const now = new Date().toISOString();
  return {
    id: generateSessionId(),
    name: `Chat ${getSessionCount() + 1}`,
    messages: [{
      role: 'assistant',
      content: `👋 Welcome! I'm your Crustdata API assistant. I can help you with:
- API usage questions
- Documentation clarification
- Best practices
- Troubleshooting

Feel free to ask any questions about the Crustdata APIs!`
    }],
    createdAt: now,
    lastUpdated: now,
  };
}

function generateSessionId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function getSessionCount(): number {
  const sessions = getAllSessions();
  return sessions.length;
}

export function getAllSessions(): ChatSession[] {
  try {
    const savedSessions = localStorage.getItem(CHAT_SESSIONS_KEY);
    if (savedSessions) {
      return JSON.parse(savedSessions);
    }
  } catch (error) {
    console.error('Failed to load chat sessions:', error);
  }
  return [];
}

export function saveSession(session: ChatSession) {
  try {
    const sessions = getAllSessions();
    const existingIndex = sessions.findIndex(s => s.id === session.id);
    
    if (existingIndex >= 0) {
      sessions[existingIndex] = {
        ...session,
        lastUpdated: new Date().toISOString()
      };
    } else {
      sessions.push(session);
    }
    
    localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error('Failed to save chat session:', error);
  }
}

export function deleteSession(sessionId: string) {
  try {
    const sessions = getAllSessions();
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(updatedSessions));
  } catch (error) {
    console.error('Failed to delete chat session:', error);
  }
}

export function getSession(sessionId: string): ChatSession | null {
  try {
    const sessions = getAllSessions();
    return sessions.find(s => s.id === sessionId) || null;
  } catch (error) {
    console.error('Failed to get chat session:', error);
    return null;
  }
}

export function updateSessionName(sessionId: string, newName: string) {
  try {
    const sessions = getAllSessions();
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      session.name = newName;
      session.lastUpdated = new Date().toISOString();
      localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(sessions));
    }
  } catch (error) {
    console.error('Failed to update session name:', error);
  }
} 