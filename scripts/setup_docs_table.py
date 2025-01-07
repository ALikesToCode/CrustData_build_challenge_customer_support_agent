import os
from dotenv import load_dotenv
from supabase import create_client, Client

# Load environment variables
load_dotenv()

# Initialize Supabase client
supabase: Client = create_client(
    os.getenv('NEXT_PUBLIC_SUPABASE_URL'),
    os.getenv('SUPABASE_SERVICE_ROLE_KEY')
)

def setup_docs_data():
    try:
        # Clear existing data
        print("Clearing existing data...")
        supabase.table('docs').delete().execute()

        # Create sample docs
        print("Creating sample docs...")
        docs = [
            {
                'title': 'Getting Started',
                'content': """# Getting Started

Welcome to our API documentation! This guide will help you get started with using our API.

## Authentication

To use our API, you'll need to authenticate your requests using an API key. You can obtain an API key by registering for an account.

## Making Requests

All requests should be made to the base URL: `https://api.example.com/v1`

### Example Request

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \\
     https://api.example.com/v1/users
```

## Rate Limiting

Our API implements rate limiting to ensure fair usage. By default, you can make up to 100 requests per minute.
""",
                'order': 0
            },
            {
                'title': 'API Reference',
                'content': """# API Reference

This section provides detailed information about our API endpoints.

## Users

### Get User

```http
GET /users/{id}
```

Retrieves information about a specific user.

#### Parameters

| Name | Type | Description |
|------|------|-------------|
| id   | string | The user's unique identifier |

#### Response

```json
{
  "id": "123",
  "name": "John Doe",
  "email": "john@example.com"
}
```

### Create User

```http
POST /users
```

Creates a new user.

#### Request Body

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secretpassword"
}
```
""",
                'order': 1
            }
        ]

        for doc in docs:
            result = supabase.table('docs').insert(doc).execute()
            print(f"Created doc: {doc['title']}")

        print("Sample docs created successfully!")

    except Exception as e:
        print(f"Error setting up docs data: {str(e)}")
        raise

if __name__ == '__main__':
    setup_docs_data() 