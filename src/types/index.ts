export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

export interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

export interface SidebarProps {
  apiKey: string;
  setApiKey: (key: string) => void;
} 