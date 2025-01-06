import os
from dotenv import load_dotenv

load_dotenv()

def check_env():
    google_key = os.getenv("GOOGLE_API_KEY")
    notion_token = os.getenv("NOTION_TOKEN")
    
    print("Google API Key present:", bool(google_key))
    print("Notion Token present:", bool(notion_token))

if __name__ == "__main__":
    check_env() 