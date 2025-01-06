import os
import bcrypt
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

# Initialize Supabase client
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_ANON_KEY")
supabase: Client = create_client(supabase_url, supabase_key)

def update_admin_password():
    admin_email = os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")

    if not admin_email or not admin_password:
        print("Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env")
        return

    try:
        # Hash new password
        hashed_password = bcrypt.hashpw(admin_password.encode(), bcrypt.gensalt()).decode()

        # Update admin user password
        response = supabase.table('users').update({
            'password': hashed_password
        }).eq('email', admin_email).execute()

        if response.data and len(response.data) > 0:
            print(f"Password updated successfully for {admin_email}")
        else:
            print(f"No user found with email {admin_email}")

    except Exception as e:
        print(f"Error updating password: {str(e)}")

if __name__ == "__main__":
    update_admin_password() 