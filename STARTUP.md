# Gig Workers HR Management System - Startup Guide

This guide will help you get the Gig Workers HR Management System up and running quickly.

## 🚀 Quick Start

### 1. Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **MongoDB** (v5 or higher) - [Download here](https://www.mongodb.com/try/download/community)
- **Git** - [Download here](https://git-scm.com/)

### 2. Installation

```bash
# Clone the repository
git clone <repository-url>
cd gig-workers-hr-system

# Install backend dependencies
npm install

# Install frontend dependencies
cd web-portal
npm install
cd ..
```

### 3. Environment Setup

```bash
# Copy the environment template
cp env.example .env

# Edit the .env file with your configuration
# At minimum, you need to set:
# - MONGODB_URI (if not using default)
# - JWT_SECRET (generate a strong secret)
# - EMAIL_USER and EMAIL_PASS (for notifications)
```

### 4. Database Setup

```bash
# Make sure MongoDB is running
# On Windows: Start MongoDB service
# On macOS: brew services start mongodb-community
# On Linux: sudo systemctl start mongod

# Seed the database with demo data
npm run seed
```

### 5. Start the Application

```bash
# Start the backend server (in one terminal)
npm run dev

# Start the frontend (in another terminal)
cd web-portal
npm start
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health

## 🔑 Demo Login Credentials

After seeding the database, you can use these accounts:

| Role | Email | Password | Status |
|------|-------|----------|--------|
| Admin | admin@company.com | password123 | Active |
| Team Leader | leader@company.com | password123 | Active |
| Gig Worker | worker@company.com | password123 | Active, KYC Verified |
| Gig Worker | worker3@company.com | password123 | Suspended |
| Gig Worker | worker4@company.com | password123 | KYC Pending |

## 📋 System Workflows

### 1. Admin Workflow
1. **Login** as admin
2. **Create teams** and assign team leaders
3. **Configure benefit rules** and eligibility criteria
4. **Monitor system-wide** performance and reports
5. **Terminate teams** or manage system settings

### 2. Team Leader Workflow
1. **Login** as team leader
2. **Register gig workers** with complete KYC information
3. **Review and approve** submitted tasks
4. **Manage team members** (suspend/reactivate)
5. **Monitor team performance** and scores

### 3. Gig Worker Workflow
1. **Complete KYC registration** (if not done by team leader)
2. **Submit tasks** with descriptions, duration, and evidence
3. **Track task status** and receive notifications
4. **View performance scores** and improvement areas
5. **Check benefit eligibility** and apply for benefits

## 🛠️ Development

### Project Structure

```
gig-workers-hr-system/
├── models/                 # Database models
│   ├── User.js            # User model with KYC fields
│   ├── Team.js            # Team model with termination
│   ├── Task.js            # Task model with attachments
│   ├── Score.js           # Performance scoring
│   └── Benefit.js         # Benefit management
├── routes/                # API routes
│   ├── auth.js            # Authentication
│   ├── users.js           # User management
│   ├── teams.js           # Team management
│   ├── tasks.js           # Task management
│   ├── kyc.js             # KYC verification
│   ├── benefits.js        # Benefit management
│   └── scores.js          # Performance scoring
├── middleware/             # Custom middleware
│   ├── auth.js            # Authentication middleware
│   └── validate.js        # Validation middleware
├── utils/                 # Utility functions
│   ├── notifications.js   # Email notifications
│   └── benefitEngine.js   # Benefit eligibility engine
├── web-portal/            # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   └── services/      # API services
│   └── public/            # Static files
├── scripts/               # Utility scripts
│   └── seed-demo-data.js  # Database seeding
├── uploads/               # File uploads
│   ├── kyc/              # KYC documents
│   └── tasks/            # Task evidence
└── server.js             # Main server file
```

### Available Scripts

```bash
# Backend scripts
npm start              # Start production server
npm run dev            # Start development server with nodemon
npm run seed           # Seed database with demo data
npm test               # Run tests (if available)

# Frontend scripts (in web-portal directory)
npm start              # Start development server
npm run build          # Build for production
npm test               # Run tests
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/gig-workers-hr` | No |
| `PORT` | Server port | `5000` | No |
| `JWT_SECRET` | JWT signing secret | - | Yes |
| `EMAIL_USER` | Email service username | - | Yes |
| `EMAIL_PASS` | Email service password | - | Yes |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:3000` | No |

### Database Configuration

The system uses MongoDB with the following collections:
- `users` - User accounts and KYC information
- `teams` - Team information and membership
- `tasks` - Task submissions and reviews
- `scores` - Performance scores and metrics
- `benefits` - Benefit applications and eligibility

### File Upload Configuration

- **KYC Documents**: Stored in `uploads/kyc/`
- **Task Evidence**: Stored in `uploads/tasks/`
- **Max File Size**: 10MB (configurable)
- **Allowed Types**: Images, PDFs, Documents

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string in `.env`
   - Verify database permissions

2. **Email Notifications Not Working**
   - Check email credentials in `.env`
   - Verify email service configuration
   - Check spam folder for test emails

3. **File Upload Issues**
   - Ensure `uploads` directory exists
   - Check file size limits
   - Verify file type restrictions

4. **CORS Errors**
   - Update `FRONTEND_URL` in `.env`
   - Check CORS configuration in `server.js`

### Logs

- **Backend logs**: Check console output
- **Frontend logs**: Check browser console
- **Database logs**: Check MongoDB logs

## 📚 API Documentation

### Authentication
All API endpoints (except login) require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### Response Format
All API responses follow this format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Success message"
}
```

### Error Format
```json
{
  "success": false,
  "error": "Error message",
  "details": "Additional error details"
}
```

## 🚀 Production Deployment

### 1. Environment Setup
- Set `NODE_ENV=production`
- Use strong JWT secrets
- Configure production MongoDB
- Set up email service
- Configure file storage (AWS S3/Cloudinary)

### 2. Security
- Enable HTTPS
- Configure CORS properly
- Set up rate limiting
- Use environment variables for secrets
- Enable database authentication

### 3. Monitoring
- Set up logging
- Monitor performance
- Set up error tracking
- Configure backups

## 🤝 Support

If you encounter any issues:

1. Check this guide first
2. Review the API documentation
3. Check the code comments
4. Create an issue in the repository

## 📝 License

This project is licensed under the MIT License.

---

**Happy coding! 🎉**