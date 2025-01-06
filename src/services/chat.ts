interface ChatResponse {
  response: string;
  error?: string;
}

class ChatService {
  private readonly defaultApiKey: string = 'use_env';

  constructor() {
    // No need to read environment variable here since we'll use 'use_env'
  }

  async sendMessage(message: string, isLoggedIn: boolean = false, userApiKey?: string): Promise<ChatResponse> {
    try {
      const api_key = isLoggedIn && userApiKey ? userApiKey : this.defaultApiKey;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          api_key,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific Gemini API errors
        if (data.detail?.message?.includes('Invalid API key')) {
          throw new Error('Invalid API key or insufficient permissions');
        }
        throw new Error(data.detail?.message || 'Failed to send message');
      }

      return data;
    } catch (error) {
      console.error('Chat service error:', error);
      throw error;
    }
  }
}

export const chatService = new ChatService(); 