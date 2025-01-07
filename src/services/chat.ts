interface ChatResponse {
  response: string;
  error?: string;
}

interface Message {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Chat {
  id: string;
  title: string;
  user_id?: string;
  created_at: string;
  updated_at: string;
}

class ChatService {
  private readonly defaultApiKey: string = 'use_env';
  private readonly backendUrl: string = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';

  constructor() {
    // No need to read environment variable here since we'll use 'use_env'
  }

  async sendMessage(
    message: string, 
    conversationId: string,
    isLoggedIn: boolean = false, 
    userApiKey?: string
  ): Promise<Response> {
    try {
      const api_key = isLoggedIn && userApiKey ? userApiKey : this.defaultApiKey;

      const response = await fetch(`${this.backendUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          api_key,
          conversation_id: conversationId,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail?.message || data.detail || 'Failed to send message');
      }

      return response;
    } catch (error) {
      console.error('Chat service error:', error);
      throw error;
    }
  }

  async getChats(): Promise<{ chats: Chat[] }> {
    try {
      const response = await fetch(`${this.backendUrl}/api/chats`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to fetch chats');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching chats:', error);
      throw error;
    }
  }

  async getChat(chatId: string): Promise<{ chat: Chat; messages: Message[] }> {
    try {
      const response = await fetch(`${this.backendUrl}/api/chat/${chatId}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to fetch chat');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching chat:', error);
      throw error;
    }
  }

  async createChat(title?: string): Promise<Chat> {
    try {
      const response = await fetch(`${this.backendUrl}/api/chats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: title || "New Conversation" }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create chat');
      }
      const data = await response.json();
      return data.chat;
    } catch (error) {
      console.error('Error creating chat:', error);
      throw error;
    }
  }

  async updateChat(chatId: string, title: string): Promise<void> {
    try {
      const response = await fetch(`${this.backendUrl}/api/chat/${chatId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to update chat');
      }
    } catch (error) {
      console.error('Error updating chat:', error);
      throw error;
    }
  }

  async deleteChat(chatId: string): Promise<void> {
    try {
      const response = await fetch(`${this.backendUrl}/api/chat/${chatId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to delete chat');
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
      throw error;
    }
  }
}

export const chatService = new ChatService(); 