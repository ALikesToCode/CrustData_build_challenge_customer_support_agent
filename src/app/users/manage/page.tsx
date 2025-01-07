'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';

interface User {
  id: string;
  email: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

interface CreateUserData {
  email: string;
  password: string;
  is_admin: boolean;
}

export default function ManageUsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [createUserData, setCreateUserData] = useState<CreateUserData>({
    email: '',
    password: '',
    is_admin: false,
  });
  const [processingUsers, setProcessingUsers] = useState<Set<string>>(new Set());
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated' || (session?.user && !(session.user as any).isAdmin)) {
      router.push('/');
      return;
    }

    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('/api/users');

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        setUsers(data);
      } catch (err) {
        console.error('Error fetching users:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch users');
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated' && (session.user as any).isAdmin) {
      fetchUsers();
    }
  }, [session, status, router]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingUser) return;

    try {
      setIsCreatingUser(true);
      setError(null);
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createUserData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create user');
      }

      const newUser = await response.json();
      setUsers([newUser, ...users]);
      setIsCreateModalOpen(false);
      setCreateUserData({ email: '', password: '', is_admin: false });
    } catch (err) {
      console.error('Error creating user:', err);
      setError(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleUpdateUser = async (userId: string, isAdmin: boolean) => {
    if (processingUsers.has(userId)) return;

    try {
      setProcessingUsers(prev => new Set(prev).add(userId));
      setError(null);
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_admin: isAdmin }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update user');
      }

      const updatedUser = await response.json();
      setUsers(users.map(user => user.id === userId ? updatedUser : user));
    } catch (err) {
      console.error('Error updating user:', err);
      setError(err instanceof Error ? err.message : 'Failed to update user');
    } finally {
      setProcessingUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (processingUsers.has(userId)) return;
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      setProcessingUsers(prev => new Set(prev).add(userId));
      setError(null);
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete user');
      }

      setUsers(users.filter(user => user.id !== userId));
    } catch (err) {
      console.error('Error deleting user:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    } finally {
      setProcessingUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 bg-background-primary pt-24 pb-12 px-4 sm:px-6 lg:px-8">
          <div className="h-full flex items-center justify-center">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              <span className="text-text-primary">Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 bg-white dark:bg-slate-900 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="sm:flex sm:items-center">
              <div className="sm:flex-auto">
                <h1 className="text-2xl font-semibold text-text-primary">Users</h1>
                <p className="mt-2 text-sm text-text-secondary">
                  A list of all users in the system including their email, admin status, and account creation date.
                </p>
              </div>
              <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  disabled={isCreatingUser}
                >
                  Add user
                </button>
              </div>
            </div>

            {error && (
              <div className="mt-6 rounded-md bg-red-50 dark:bg-red-900/50 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                      {error}
                    </h3>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 flow-root">
              <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                <div className="inline-block min-w-full py-2 align-middle">
                  <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 rounded-lg">
                    <table className="min-w-full divide-y divide-border">
                      <thead className="bg-slate-50 dark:bg-slate-800">
                        <tr>
                          <th scope="col" className="py-4 pl-6 pr-3 text-left text-sm font-semibold text-text-primary">
                            Email
                          </th>
                          <th scope="col" className="px-4 py-4 text-left text-sm font-semibold text-text-primary">
                            Admin
                          </th>
                          <th scope="col" className="px-4 py-4 text-left text-sm font-semibold text-text-primary">
                            Created At
                          </th>
                          <th scope="col" className="px-4 py-4 text-left text-sm font-semibold text-text-primary">
                            Last Updated
                          </th>
                          <th scope="col" className="relative py-4 pl-4 pr-6">
                            <span className="sr-only">Actions</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background-primary">
                        {users.map((user) => (
                          <tr key={user.id} className="hover:bg-background-hover transition-colors">
                            <td className="whitespace-nowrap py-4 pl-6 pr-3 text-sm text-text-primary">
                              {user.email}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm">
                              <select
                                value={user.is_admin ? 'admin' : 'user'}
                                onChange={(e) => handleUpdateUser(user.id, e.target.value === 'admin')}
                                className="block w-full rounded-md border-border bg-background-secondary px-3 py-2 text-sm text-text-primary shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                disabled={processingUsers.has(user.id)}
                              >
                                <option value="user">User</option>
                                <option value="admin">Admin</option>
                              </select>
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-text-secondary">
                              {new Date(user.created_at).toISOString().split('T')[0]}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-text-secondary">
                              {new Date(user.updated_at).toISOString().split('T')[0]}
                            </td>
                            <td className="relative whitespace-nowrap py-4 pl-4 pr-6 text-right text-sm font-medium">
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                disabled={processingUsers.has(user.id)}
                              >
                                {processingUsers.has(user.id) ? 'Processing...' : 'Delete'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create User Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm" onClick={() => !isCreatingUser && setIsCreateModalOpen(false)} />
          
          <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <div className="relative transform overflow-hidden rounded-lg bg-white dark:bg-slate-900 px-6 pb-6 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-8">
              <div className="absolute right-0 top-0 hidden pr-4 pt-4 sm:block">
                <button
                  type="button"
                  className="rounded-md text-slate-400 hover:text-slate-500 dark:text-slate-500 dark:hover:text-slate-400 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  onClick={() => !isCreatingUser && setIsCreateModalOpen(false)}
                  disabled={isCreatingUser}
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                  <h3 className="text-lg font-semibold leading-6 text-slate-900 dark:text-white">
                    Create new user
                  </h3>
                  <form onSubmit={handleCreateUser} className="mt-6 space-y-6">
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-slate-900 dark:text-white">
                        Email address
                      </label>
                      <input
                        type="email"
                        name="email"
                        id="email"
                        value={createUserData.email}
                        onChange={(e) => setCreateUserData({ ...createUserData, email: e.target.value })}
                        className="mt-2 block w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-slate-900 dark:text-white shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        required
                        disabled={isCreatingUser}
                      />
                    </div>
                    <div>
                      <label htmlFor="password" className="block text-sm font-medium text-slate-900 dark:text-white">
                        Password
                      </label>
                      <input
                        type="password"
                        name="password"
                        id="password"
                        value={createUserData.password}
                        onChange={(e) => setCreateUserData({ ...createUserData, password: e.target.value })}
                        className="mt-2 block w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-slate-900 dark:text-white shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        required
                        disabled={isCreatingUser}
                      />
                    </div>
                    <div className="relative flex items-start">
                      <div className="flex h-6 items-center">
                        <input
                          id="is_admin"
                          name="is_admin"
                          type="checkbox"
                          checked={createUserData.is_admin}
                          onChange={(e) => setCreateUserData({ ...createUserData, is_admin: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={isCreatingUser}
                        />
                      </div>
                      <div className="ml-3 text-sm leading-6">
                        <label htmlFor="is_admin" className="font-medium text-slate-900 dark:text-white">
                          Admin user
                        </label>
                      </div>
                    </div>
                    <div className="mt-6 sm:mt-6 sm:flex sm:flex-row-reverse">
                      <button
                        type="submit"
                        className="inline-flex w-full justify-center items-center rounded-md bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 sm:ml-3 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        disabled={isCreatingUser}
                      >
                        {isCreatingUser ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Creating...
                          </>
                        ) : (
                          'Create'
                        )}
                      </button>
                      <button
                        type="button"
                        className="mt-3 inline-flex w-full justify-center rounded-md bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white shadow-sm ring-1 ring-inset ring-slate-300 dark:ring-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 sm:mt-0 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        onClick={() => !isCreatingUser && setIsCreateModalOpen(false)}
                        disabled={isCreatingUser}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 