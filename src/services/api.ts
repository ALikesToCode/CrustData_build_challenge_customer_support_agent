const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export interface User {
  email: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  is_admin: boolean;
}

class ApiService {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'An error occurred');
    }
    return response.json();
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    return this.request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getUser(email: string): Promise<User> {
    return this.request(`/api/db/users/${email}`);
  }

  async getUsers(): Promise<User[]> {
    return this.request('/api/db/users');
  }

  async createUser(email: string, password: string, is_admin: boolean = false): Promise<User> {
    return this.request('/api/db/users', {
      method: 'POST',
      body: JSON.stringify({ email, password, is_admin }),
    });
  }
}

export const apiService = new ApiService(); 