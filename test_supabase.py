import os
from dotenv import load_dotenv
from supabase import create_client
import bcrypt
import asyncio

load_dotenv()

# Initialize Supabase client
supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

async def test_supabase_connection():
    try:
        # Create Supabase client
        supabase = create_client(supabase_url, supabase_key)
        print("✅ Successfully connected to Supabase")

        # Create admin user
        admin_user = {
            'email': os.getenv("ADMIN_EMAIL"),
            'password': bcrypt.hashpw(os.getenv("ADMIN_PASSWORD").encode(), bcrypt.gensalt()).decode(),
            'is_admin': True
        }

        print("\nTrying to create admin user...")
        try:
            response = supabase.table('users').insert(admin_user).execute()
            print("✅ Successfully created admin user")
            print(f"User data: {response.data[0]}")
        except Exception as e:
            print(f"⚠️ Admin user creation error (might already exist): {str(e)}")
        
        # Test user retrieval
        print("\nTrying to fetch admin user...")
        response = supabase.table('users').select('*').eq('email', os.getenv("ADMIN_EMAIL")).execute()
        
        if response.data:
            print("✅ Successfully retrieved admin user")
            print(f"Retrieved user: {response.data[0]}")
        else:
            print("❌ Failed to retrieve admin user")

        # Test regular user creation
        test_user = {
            'email': 'test@example.com',
            'password': bcrypt.hashpw('test123'.encode(), bcrypt.gensalt()).decode(),
            'is_admin': False
        }

        print("\nTrying to create test user...")
        try:
            response = supabase.table('users').insert(test_user).execute()
            print("✅ Successfully created test user")
            print(f"User data: {response.data[0]}")
        except Exception as e:
            print(f"⚠️ Test user creation error (might already exist): {str(e)}")

        # Test user authentication
        print("\nTrying to authenticate test user...")
        try:
            # Get the test user's stored password
            response = supabase.table('users').select('password').eq('email', 'test@example.com').execute()
            if response.data:
                stored_password = response.data[0]['password']
                # Verify password
                if bcrypt.checkpw('test123'.encode(), stored_password.encode()):
                    print("✅ Successfully authenticated test user")
                else:
                    print("❌ Password verification failed")
            else:
                print("❌ Test user not found")
        except Exception as e:
            print(f"❌ Authentication error: {str(e)}")

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        raise e

if __name__ == "__main__":
    print("Starting Supabase connection test...")
    asyncio.run(test_supabase_connection()) 