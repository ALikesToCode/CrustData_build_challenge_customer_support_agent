m ,mkmnjhuikmnhyui8okmnb vghyuikjhu78#!/bin/bash

# Exit on error
set -e

echo "🚀 Starting deployment process..."

# Load environment variables
if [ -f .env.production ]; then
    echo "📝 Loading production environment variables..."
    export $(cat .env.production | grep -v '^#' | xargs)
else
    echo "⚠️ No .env.production file found. Make sure all environment variables are set in your deployment environment."
    exit 1
fi

# Verify required environment variables
required_vars=(
    "DATABASE_URL"
    "SUPABASE_URL"
    "SUPABASE_ANON_KEY"
    "SUPABASE_SERVICE_ROLE_KEY"
    "JWT_SECRET_KEY"
    "NEXTAUTH_SECRET"
    "GEMINI_API_KEY"
)

for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Error: Required environment variable $var is not set"
        exit 1
    fi
done

# Setup Python virtual environment
echo "🐍 Setting up Python environment..."
python -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm install --production

# Build the Next.js frontend
echo "🏗️ Building the frontend..."
npm run build

# Run database migrations if they exist
if [ -d "migrations" ]; then
    echo "🔄 Running database migrations..."
    for migration in migrations/*.sql; do
        if [ -f "$migration" ]; then
            echo "Running migration: $migration"
            PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -U $POSTGRES_USER -d $POSTGRES_DATABASE -f "$migration"
        fi
    done
fi

# Start the Python backend with Gunicorn
echo "🌟 Starting the Python backend..."
if [ -n "$PM2_NAME" ]; then
    # If PM2 is being used
    echo "♻️ Using PM2 for process management..."
    
    # Start Python backend
    pm2 delete "${PM2_NAME}-backend" 2>/dev/null || true
    pm2 start "gunicorn app:app -b 127.0.0.1:${BACKEND_PORT:-5000} -w ${GUNICORN_WORKERS:-4} --threads ${GUNICORN_THREADS:-2}" \
        --name "${PM2_NAME}-backend" \
        --env FLASK_ENV=production \
        --env FLASK_APP=app.py
    
    # Start Next.js frontend
    pm2 delete "${PM2_NAME}-frontend" 2>/dev/null || true
    pm2 start npm --name "${PM2_NAME}-frontend" -- start
    
    # Save PM2 configuration
    pm2 save

    echo "📊 Monitoring processes..."
    pm2 monit
else
    # Direct start (not recommended for production)
    echo "⚠️ Running without PM2 (not recommended for production)"
    # Start Python backend in background
    gunicorn app:app -b 127.0.0.1:${BACKEND_PORT:-5000} -w ${GUNICORN_WORKERS:-4} --threads ${GUNICORN_THREADS:-2} &
    # Start Next.js frontend
    npm start
fi

echo "✅ Deployment completed successfully!"
echo "🔍 Backend running on port ${BACKEND_PORT:-5000}"
echo "🔍 Frontend running on port ${FRONTEND_PORT:-3000}"
echo "
📝 Next steps:
1. Make sure Nginx is configured and running
2. Verify SSL certificates are in place
3. Check database connectivity
4. Test the application endpoints
5. Monitor the logs for any issues
" 