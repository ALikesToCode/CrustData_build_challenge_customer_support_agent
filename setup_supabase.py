import os
from dotenv import load_dotenv
import asyncio
import httpx
from supabase import create_client

load_dotenv()

# Initialize Supabase client
supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
jwt_secret = os.getenv("SUPABASE_JWT_SECRET")

async def setup_supabase():
    try:
        print("Starting Supabase setup...")
        supabase = create_client(supabase_url, supabase_key)
        print("✅ Connected to Supabase")

        # Create users table using the Management API
        print("\nCreating users table...")
        create_table_sql = """
        CREATE TABLE IF NOT EXISTS public.users (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            is_admin BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );

        CREATE INDEX IF NOT EXISTS users_email_idx ON public.users(email);

        -- Create trigger to update updated_at timestamp
        CREATE OR REPLACE FUNCTION public.update_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = TIMEZONE('utc', NOW());
            RETURN NEW;
        END;
        $$ language 'plpgsql';

        DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
        CREATE TRIGGER update_users_updated_at
            BEFORE UPDATE ON public.users
            FOR EACH ROW
            EXECUTE FUNCTION public.update_updated_at_column();

        -- Grant access to authenticated users
        ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Users can view their own data." ON public.users;
        CREATE POLICY "Users can view their own data." ON public.users FOR SELECT
            USING (auth.uid()::text = id::text);
        
        DROP POLICY IF EXISTS "Users can update their own data." ON public.users;
        CREATE POLICY "Users can update their own data." ON public.users FOR UPDATE
            USING (auth.uid()::text = id::text);
        """

        # Execute SQL using the Management API
        headers = {
            "apikey": supabase_key,
            "Authorization": f"Bearer {jwt_secret}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{supabase_url}/rest/v1/",
                headers=headers,
                json={"query": create_table_sql}
            )
            
            if response.status_code in [200, 201]:
                print("✅ Users table created successfully")
            else:
                print(f"⚠️ Table creation response: {response.status_code} - {response.text}")

        # Create default admin user
        print("\nCreating default admin user...")
        try:
            # First, create the auth user
            auth_response = supabase.auth.admin.create_user({
                "email": os.getenv("ADMIN_EMAIL"),
                "password": os.getenv("ADMIN_PASSWORD"),
                "email_confirm": True  # Auto-confirm email
            })
            print("✅ Admin auth user created")

            # Then create the user profile
            user_response = supabase.table('users').insert({
                'email': os.getenv("ADMIN_EMAIL"),
                'password': os.getenv("ADMIN_PASSWORD"),  # We'll hash this in the app
                'is_admin': True
            }).execute()
            print("✅ Admin user profile created")

        except Exception as e:
            print(f"⚠️ Admin user creation error (might already exist): {str(e)}")

        print("\nSetup completed successfully!")

    except Exception as e:
        print(f"❌ Setup error: {str(e)}")
        raise e

if __name__ == "__main__":
    asyncio.run(setup_supabase()) 