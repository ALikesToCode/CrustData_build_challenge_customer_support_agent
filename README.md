# CrustData Build Challenge - Customer Support Agent

A modern web application built with Next.js and FastAPI that serves as an AI-powered customer support agent for the CrustData API. The application provides interactive documentation, real-time chat support, and user management features.

## Features

- 🤖 AI-powered chat assistant for API support using Google Gemini
- 📚 Interactive API documentation browser
- 🌓 Dark/Light theme support
- 👥 User authentication and authorization with Supabase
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
  - Next Auth

- **Backend:**
  - FastAPI
  - Google Gemini AI
  - Supabase
  - JWT Authentication
  - bcrypt for password hashing
  - Gunicorn for production deployment

- **DevOps:**
  - PM2 for process management
  - Nginx for reverse proxy
  - Docker support
  - Automated deployment scripts

## Prerequisites

- Node.js 16+
- Python 3.8+
- Supabase account
- Google Gemini API key
- PM2 (for production)
- Nginx (for production)

## Development Setup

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

Create a `.env` file in the root directory:

```env
# Backend environment variables
GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
JWT_SECRET_KEY=your_jwt_secret_here
BACKEND_PORT=8000
FRONTEND_PORT=3000

# Admin credentials
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password

# Database URLs
DATABASE_URL=your_supabase_database_url
POSTGRES_URL=your_supabase_postgres_url
POSTGRES_URL_NON_POOLING=your_supabase_non_pooling_url

# Supabase Configuration
SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_JWT_SECRET=your_supabase_jwt_secret
SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Next.js Configuration
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret
ALLOWED_ORIGINS=http://localhost:3000
```

### 4. Start Development Servers

Backend:
```bash
python app.py
```

Frontend:
```bash
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:8000

## Production Deployment

### 1. Set Up Production Environment

Create a `.env.production` file:
```bash
cp .env.production.example .env.production
nano .env.production
```

Update all the necessary environment variables with your production values.

### 2. Install Production Dependencies

```bash
# Install PM2 globally
npm install -g pm2

# Install Python production dependencies
pip install gunicorn
```

### 3. Configure Nginx

```bash
# Copy Nginx configuration
sudo cp nginx.conf /etc/nginx/nginx.conf

# Update the configuration with your domain
sudo nano /etc/nginx/nginx.conf

# Test and restart Nginx
sudo nginx -t
sudo systemctl restart nginx
```

### 4. Deploy the Application

```bash
# Make the deployment script executable
chmod +x deploy.sh

# Run the deployment
./deploy.sh
```

The deployment script will:
- Verify environment variables
- Set up Python virtual environment
- Install dependencies
- Build the Next.js frontend
- Run database migrations
- Start both frontend and backend with PM2
- Configure process monitoring

### 5. Post-Deployment Steps

1. Set up SSL certificates:
```bash
sudo certbot --nginx -d your-domain.com
```

2. Monitor the application:
```bash
pm2 monit
```

3. View logs:
```bash
# Frontend logs
pm2 logs crustdata-chat-frontend

# Backend logs
pm2 logs crustdata-chat-backend
```

## Features in Detail

### AI Chat Assistant
- Powered by Google Gemini AI
- Context-aware responses based on documentation
- Code snippet support with syntax highlighting
- Rate limiting for non-authenticated users

### Documentation Management
- Markdown-based documentation editor
- Real-time preview
- Version control support
- Search functionality

### User Management
- Supabase authentication integration
- Role-based access control
- Admin dashboard for user management
- Secure password handling

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

Source-available, not open source: free for noncommercial use, no AI training, and no rights for Anthropic, OpenAI, Google or Meta. See [LICENSE](LICENSE). Versions published before this change stay under the MIT License.

## Acknowledgments

- CrustData API Documentation
- Next.js Team
- FastAPI Team
- Tailwind CSS Team
- Google Gemini AI Team
- Supabase Team
