import os
import bcrypt
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

# Initialize Supabase client
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_ANON_KEY")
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

        # Create admin user
        response = supabase.table('users').insert({
            'email': admin_email,
            'password': hashed_password,
            'is_admin': True
        }).execute()

        if response.data:
            print(f"Admin user {admin_email} created successfully")
        else:
            print("Failed to create admin user")

    except Exception as e:
        print(f"Error creating admin user: {str(e)}")

if __name__ == "__main__":
    create_admin_user() 