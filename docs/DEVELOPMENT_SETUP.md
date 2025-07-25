# Development Setup Guide

## Quick Start

To run the Sabroso application in development mode, you need to start both the backend and frontend servers.

### Backend Server (Required)

The backend server must be running for the frontend to work properly.

```bash
# Navigate to backend directory
cd sabroso-back

# Install dependencies (first time only)
npm install

# Start the development server
npm run start:dev
```

The backend will be available at: `http://localhost:3000`
API endpoints: `http://localhost:3000/api`
Swagger documentation: `http://localhost:3000/api/docs`

### Frontend Server

```bash
# Navigate to frontend directory
cd sabroso-front

# Install dependencies (first time only)
npm install

# Start the development server
npm run dev
```

The frontend will be available at: `http://localhost:5173`

## Troubleshooting

### "Network Error" or "Backend not available"

If you see network errors in the frontend:

1. **Check if backend is running**: Open `http://localhost:3000/health` in your browser
2. **Start the backend**: Run `npm run start:dev` in the `sabroso-back` folder
3. **Check ports**: Make sure port 3000 is not being used by another application
4. **Environment variables**: Verify that `.env` files are properly configured

### Backend Health Check

The application includes a backend status indicator in development mode:
- Green dot (✅): Backend is connected and working
- Red dot (❌): Backend is not available
- Yellow dot (⏳): Checking connection status

### Environment Configuration

Make sure these environment variables are set in `sabroso-front/.env`:

```env
VITE_API_SERVER_URL=http://localhost:3000/api
VITE_AUTH0_DOMAIN=your-auth0-domain
VITE_AUTH0_CLIENT_ID=your-auth0-client-id
VITE_AUTH0_AUDIENCE=https://api-test/
```

And in `sabroso-back/.env`:

```env
PORT=3000
NODE_ENV=development
DB_USERNAME=sabroso_user
DB_PASSWORD=sabroso_pass
DB_NAME=sabroso_db
# ... other environment variables
```

## Database Setup

The application uses PostgreSQL. Make sure you have:

1. PostgreSQL installed and running
2. Database `sabroso_db` created
3. User `sabroso_user` with appropriate permissions
4. Run migrations: `npm run migration:run` in the backend directory

## Common Issues

1. **CORS Errors**: The backend is configured to allow CORS from all origins in development
2. **Authentication**: Test users are available in development mode for testing different roles
3. **Database Connection**: Check PostgreSQL is running and environment variables are correct
4. **Port Conflicts**: Change ports in environment variables if needed

## Development Features

- Hot reload on both frontend and backend
- Backend status indicator
- Test user selector for role testing
- Detailed error logging in development mode
- Swagger API documentation at `/api/docs`
