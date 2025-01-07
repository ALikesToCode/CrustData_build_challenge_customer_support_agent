import os
import bcrypt
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

# Initialize Supabase client with service role key
supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")  # Use service role key for admin operations
supabase: Client = create_client(supabase_url, supabase_key)

def create_admin_user():
    admin_email = os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")

    if not admin_email or not admin_password:
        print("Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env")
        return

    try:
        # Check if admin user already exists
        response = supabase.table('users').select('*').eq('email', admin_email).execute()
        if response.data and len(response.data) > 0:
            print(f"Admin user {admin_email} already exists")
            return

        # Hash password
        hashed_password = bcrypt.hashpw(admin_password.encode(), bcrypt.gensalt()).decode()

        # Temporarily disable RLS
        supabase.rpc('exec', {'sql': 'ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;'}).execute()

        # Create admin user
        response = supabase.table('users').insert({
            'email': admin_email,
            'password': hashed_password,
            'is_admin': True
        }).execute()

        # Re-enable RLS
        supabase.rpc('exec', {'sql': '''
            ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
            
            DROP POLICY IF EXISTS "Users can view their own data." ON public.users;
            CREATE POLICY "Users can view their own data." ON public.users FOR SELECT
                USING (auth.uid()::text = id::text OR is_admin = true);
            
            DROP POLICY IF EXISTS "Users can update their own data." ON public.users;
            CREATE POLICY "Users can update their own data." ON public.users FOR UPDATE
                USING (auth.uid()::text = id::text);

            DROP POLICY IF EXISTS "Admins can do everything." ON public.users;
            CREATE POLICY "Admins can do everything." ON public.users
                USING (is_admin = true);
        '''}).execute()

        if response.data:
            print(f"Admin user {admin_email} created successfully")
        else:
            print("Failed to create admin user")

    except Exception as e:
        print(f"Error creating admin user: {str(e)}")

if __name__ == "__main__":
    create_admin_user() 