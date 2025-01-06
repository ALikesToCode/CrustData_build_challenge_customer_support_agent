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

export interface DocFile {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  category: string;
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

    try {
      const response = await fetch(url, { ...options, headers });
      
      if (response.status === 401) {
        // Token expired or invalid
        this.token = null;
        throw new Error('Authentication required');
      }
      
      if (response.status === 403) {
        throw new Error('Access denied. Insufficient permissions');
      }
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
        throw new Error(error.detail || 'An error occurred');
      }
      
      return response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await this.request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    if (response.access_token) {
      this.setToken(response.access_token);
    }
    
    return response;
  }

  async getUser(email: string): Promise<User> {
    if (!this.token) {
      throw new Error('Authentication required');
    }
    return this.request(`/api/db/users/${email}`);
  }

  async getUsers(): Promise<User[]> {
    if (!this.token) {
      throw new Error('Authentication required');
    }
    return this.request('/api/db/users');
  }

  async createUser(email: string, password: string, is_admin: boolean = false): Promise<User> {
    return this.request('/api/db/users', {
      method: 'POST',
      body: JSON.stringify({ email, password, is_admin }),
    });
  }

  async getDocs(): Promise<DocFile[]> {
    return this.request('/api/docs');
  }

  async getDoc(id: string): Promise<DocFile> {
    return this.request(`/api/docs/${id}`);
  }

  async createDoc(doc: Omit<DocFile, 'id' | 'lastModified'>): Promise<DocFile> {
    return this.request('/api/docs', {
      method: 'POST',
      body: JSON.stringify(doc),
    });
  }

  async updateDoc(id: string, doc: Partial<DocFile>): Promise<DocFile> {
    return this.request(`/api/docs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(doc),
    });
  }

  async deleteDoc(id: string): Promise<void> {
    return this.request(`/api/docs/${id}`, {
      method: 'DELETE',
    });
  }
}

export const apiService = new ApiService(); 