# CrustData Build Challenge - Customer Support Agent

A modern web application built with Next.js and FastAPI that serves as an AI-powered customer support agent for the CrustData API. The application provides interactive documentation, real-time chat support, and user management features.

## Features

- 🤖 AI-powered chat assistant for API support
- 📚 Interactive API documentation browser
- 🌓 Dark/Light theme support
- 👥 User authentication and authorization
- 🔐 Admin panel for user management
- 💬 Real-time chat with markdown support
- 📱 Responsive design for all devices
- 🔍 Search functionality across documentation
- 🎨 Modern UI with Tailwind CSS

## Tech Stack

- **Frontend:**
  - Next.js 13+ with App Router
  - TypeScript
  - Tailwind CSS
  - React Markdown
  - Next Themes
  - React Syntax Highlighter

- **Backend:**
  - FastAPI
  - Google Gemini AI
  - Supabase
  - JWT Authentication
  - bcrypt for password hashing

## Prerequisites

- Node.js 16+
- Python 3.8+
- Supabase account
- Google Gemini API key

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd CrustData_build_challenge_customer_support_agent
```

### 2. Install Dependencies

Backend:
```bash
pip install -r requirements.txt
```

Frontend:
```bash
npm install
```

### 3. Environment Setup

Create a `.env` file in the root directory with the following variables:

```env
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
JWT_SECRET_KEY=your_jwt_secret_key_here
BACKEND_PORT=8000
FRONTEND_PORT=3000

# Admin credentials
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin_password_here

# Supabase configuration
SUPABASE_URL=your_supabase_url_here
SUPABASE_JWT_SECRET=your_supabase_jwt_secret_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Database configuration (using proxy)
DATABASE_URL=http://localhost:8000/api/db
DATABASE_PROXY_URL=http://localhost:8000/api/db/proxy

NEXT_PUBLIC_API_URL=http://localhost:5000
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your_nextauth_secret_here
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_admin_password_here
ALLOWED_ORIGINS=http://localhost:3001
```

### 4. Initialize the Database

Run the following commands to set up the database and create the admin user:

```bash
python init_admin.py
python setup_supabase.py
```

### 5. Start the Application

Start the backend server:
```bash
python app.py
```

Start the frontend development server:
```bash
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:8000

## Features in Detail

### AI Chat Assistant
- Provides instant responses to API-related questions
- Context-aware responses based on documentation
- Support for code snippets and markdown formatting
- Rate limiting for non-authenticated users

### Documentation Browser
- Interactive documentation navigation
- Syntax highlighting for code examples
- Dark/Light theme support
- Search functionality

### User Management
- User authentication and authorization
- Admin panel for user management
- Secure password hashing
- JWT-based authentication

### API Integration
- Real-time API testing
- Request/Response examples
- Error handling and suggestions
- Rate limiting and usage tracking

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- CrustData API Documentation
- Next.js Team
- FastAPI Team
- Tailwind CSS Team
