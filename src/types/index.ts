export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface User {
  id: string;
  email: string;
  is_admin: boolean;
} 