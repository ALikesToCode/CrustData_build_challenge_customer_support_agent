class DatabaseService {
  private async request(method: string, url: string, body?: Record<string, unknown>) {
    try {
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        ...(body && { body: JSON.stringify(body) }),
      };

      const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin;
      const response = await fetch(`${baseUrl}/api/db${url}`, options);
      
      if (!response.ok) {
        const error = await response.text();
        console.error(`Database request failed: ${error}`);
        throw new Error(error);
      }

      return response.json();
    } catch (error) {
      console.error('Database service error:', error);
      throw error;
    }
  }

  async query(table: string, query?: string) {
    try {
      const params = new URLSearchParams({ table });
      if (query) {
        params.append('query', query);
      }
      return this.request('GET', `?${params.toString()}`);
    } catch (error) {
      console.error(`Query error for table ${table}:`, error);
      throw error;
    }
  }

  async insert(table: string, data: Record<string, unknown>) {
    try {
      return this.request('POST', '', { table, data });
    } catch (error) {
      console.error(`Insert error for table ${table}:`, error);
      throw error;
    }
  }

  async getUser(email: string) {
    try {
      const params = new URLSearchParams({
        table: 'users',
        query: '*',
        email: email
      });
      
      const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin;
      const response = await fetch(`${baseUrl}/api/auth/user?${params.toString()}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user');
      }

      const data = await response.json();
      return data.user;
    } catch (error) {
      console.error(`Get user error for ${email}:`, error);
      throw error;
    }
  }

  async createUser(email: string, hashedPassword: string, isAdmin: boolean = false) {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin;
      const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          email,
          password: hashedPassword,
          isAdmin,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      return response.json();
    } catch (error) {
      console.error(`Create user error for ${email}:`, error);
      throw error;
    }
  }
}

export const dbService = new DatabaseService(); 