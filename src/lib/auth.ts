import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { dbService } from '@/services/db';

interface User {
  id: string;
  email: string;
  isAdmin: boolean;
}

interface Session {
  user: User;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            console.error('Missing credentials');
            throw new Error('Please enter your email and password');
          }

          // Query user through our proxy service
          const user = await dbService.getUser(credentials.email);

          if (!user) {
            console.error('No user found:', credentials.email);
            throw new Error('No user found with this email');
          }

          console.log('Comparing passwords for user:', credentials.email);
          const isPasswordValid = await compare(credentials.password, user.password);

          if (!isPasswordValid) {
            console.error('Invalid password for user:', credentials.email);
            throw new Error('Invalid password');
          }

          console.log('Login successful for user:', credentials.email);
          // Return the user object without sensitive data
          return {
            id: user.id,
            email: user.email,
            isAdmin: user.is_admin,
          };
        } catch (error) {
          console.error('Auth error:', error);
          throw error;
        }
      }
    })
  ],
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.isAdmin = (user as User).isAdmin;
        token.id = (user as User).id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session as Session).user.isAdmin = token.isAdmin || false;
        (session as Session).user.id = token.id || '';
      }
      return session;
    }
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}; 