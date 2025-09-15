# Gig Workers HR Management System

A comprehensive HR management system designed specifically for managing gig workers, including task reporting, performance scoring, KYC verification, and benefit eligibility management.

## 🚀 Features

### Core Functionality
- **User Management**: Role-based access control (Admin, Team Leader, Gig Worker)
- **KYC Verification**: Complete Know Your Customer workflow with document upload
- **Task Management**: Submit, review, and approve tasks with scoring and evidence
- **Performance Scoring**: Automated scoring system with manual adjustments
- **Benefit Management**: Advanced eligibility engine for loans, promotions, and bonuses
- **Team Management**: Organize workers into teams with leaders and termination workflows
- **File Upload**: Support for KYC documents and task evidence
- **Notifications**: Email notifications for all major events

### User Roles & Permissions

#### 👑 Admin
- Full system access and configuration
- User and team management
- Team creation and termination
- Benefit rule configuration
- System-wide reports and analytics
- KYC verification and approval

#### 👥 Team Leader
- Manage team members and tasks
- Review and approve/reject tasks
- Register gig workers with KYC
- Suspend/reactivate team members
- View team performance metrics
- Access to team-specific data

#### 👷 Gig Worker
- Complete KYC registration process
- Submit daily/weekly task reports with evidence
- View personal performance scores
- Check benefit eligibility and apply
- Track task approval status
- Upload supporting documents

## 🏗️ System Architecture

### Backend (Node.js + Express)
- **RESTful API** with JWT authentication
- **MongoDB** database with Mongoose ODM
- **Role-based middleware** for access control
- **File upload** support with Multer
- **Email notifications** with Nodemailer
- **Rate limiting** and security features
- **Advanced benefit eligibility engine**

### Frontend (React + Tailwind CSS)
- **Responsive web portal** for all user types
- **Modern UI/UX** with Tailwind CSS
- **Protected routes** based on user roles
- **Real-time updates** and notifications
- **File upload** components
- **KYC verification** workflow

### Database Models
- **User**: Enhanced with KYC fields, status management, and document storage
- **Team**: Team organization with termination and member management
- **Task**: Task submission with evidence/attachments and approval workflow
- **Score**: Performance tracking and metrics
- **Benefit**: Advanced eligibility and application management

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### Backend Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd gig-workers-hr-system
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment configuration**
```bash
cp env.example .env
# Edit .env with your configuration
```

4. **Start the backend server**
```bash
npm run dev
# Server will run on http://localhost:5000
```

### Frontend Setup

1. **Navigate to web portal directory**
```bash
cd web-portal
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the development server**
```bash
npm start
# App will run on http://localhost:3000
```

## 🧪 Demo Data & Testing

### Default Users
The system comes with comprehensive demo users for testing:

- **Admin**: `admin@company.com` / `password123`
- **Team Leader**: `leader@company.com` / `password123`
- **Gig Worker (Verified)**: `worker@company.com` / `password123`
- **Gig Worker (Suspended)**: `worker3@company.com` / `password123`
- **Gig Worker (KYC Pending)**: `worker4@company.com` / `password123`

### Sample Workflow

1. **Login** as a team leader
2. **Register a gig worker** with complete KYC information
3. **Login** as the gig worker
4. **Submit a task** with description, duration, and evidence
5. **Switch to team leader** account
6. **Review and approve** the submitted task
7. **Check score updates** and benefit eligibility

## 📱 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration (Admin only)
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### KYC Management
- `POST /api/kyc/register-gig-worker` - Register gig worker with KYC
- `PUT /api/kyc/update-profile` - Update KYC profile
- `GET /api/kyc/status/:userId` - Get KYC status
- `POST /api/kyc/verify/:userId` - Verify/reject KYC
- `GET /api/kyc/pending` - Get pending KYC verifications

### Team Management
- `POST /api/teams` - Create new team
- `GET /api/teams` - Get all teams
- `GET /api/teams/:id` - Get team by ID
- `PUT /api/teams/:id` - Update team
- `POST /api/teams/:id/members` - Add member to team
- `DELETE /api/teams/:id/members/:memberId` - Remove member from team
- `POST /api/teams/:id/suspend-member` - Suspend team member
- `POST /api/teams/:id/reactivate-member` - Reactivate team member
- `POST /api/teams/:id/terminate` - Terminate team
- `GET /api/teams/:id/performance` - Get team performance metrics

### Tasks
- `POST /api/tasks` - Submit new task (with file upload)
- `GET /api/tasks/my-tasks` - Get user's tasks
- `GET /api/tasks/team-tasks` - Get team tasks (Team Leader/Admin)
- `GET /api/tasks/:taskId` - Get specific task
- `PUT /api/tasks/:taskId` - Update task
- `PUT /api/tasks/:taskId/review` - Review task (Team Leader/Admin)
- `DELETE /api/tasks/:taskId` - Delete task
- `GET /api/tasks/stats/overview` - Get task statistics

### Benefits
- `GET /api/benefits/my-benefits` - Get user's benefits
- `GET /api/benefits/team-benefits` - Get team benefits
- `GET /api/benefits/check-eligibility/:benefitType` - Check eligibility
- `GET /api/benefits/eligible` - Get all eligible benefits
- `POST /api/benefits/apply/:benefitType` - Apply for benefit
- `PUT /api/benefits/:benefitId/approve` - Approve benefit (Admin)
- `PUT /api/benefits/:benefitId/reject` - Reject benefit (Admin)
- `PUT /api/benefits/:benefitId/cancel` - Cancel benefit application
- `GET /api/benefits/stats/overview` - Get benefit statistics
- `GET /api/benefits/rules` - Get benefit rules (Admin)
- `PUT /api/benefits/rules/:benefitType` - Update benefit rules (Admin)

### Scores
- `GET /api/scores/my-score` - Get user's score
- `GET /api/scores/team-scores` - Get team scores
- `PUT /api/scores/worker/:id/metrics` - Update performance metrics

## 🔒 Security Features

- **JWT Authentication** with role-based access control
- **Password hashing** using bcrypt
- **File upload validation** with type and size limits
- **Rate limiting** to prevent abuse
- **CORS protection** for cross-origin requests
- **Input validation** and sanitization
- **Secure headers** with Helmet.js
- **KYC document verification**

## 📊 Performance & Scalability

- **Database indexing** for optimal query performance
- **Pagination** for large datasets
- **Efficient aggregation** for statistics
- **Modular architecture** for easy scaling
- **Environment-based configuration**
- **File upload optimization**

## 🚀 Deployment

### Production Considerations
- Set `NODE_ENV=production`
- Use strong JWT secrets
- Configure MongoDB connection with authentication
- Set up proper CORS origins
- Use environment variables for sensitive data
- Implement logging and monitoring
- Configure email service (SMTP/SendGrid)
- Set up file storage (AWS S3/Cloudinary)

### Docker Support
```bash
# Build and run with Docker
docker build -t gig-workers-hr .
docker run -p 5000:5000 gig-workers-hr
```

## 🆕 New Features in Rebuilt Version

### KYC Verification System
- Complete Know Your Customer workflow
- Document upload and verification
- Address, government ID, and bank details collection
- Skills and role assignment
- Verification status tracking

### Enhanced Task Management
- File upload support for task evidence
- Improved approval workflow
- Better scoring system
- Attachment management
- Enhanced feedback system

### Advanced Benefit Engine
- Configurable eligibility rules
- Multiple benefit types (loan, promotion, bonus, training, equipment)
- Dynamic benefit amount calculation
- Cooldown periods and limits
- Comprehensive eligibility checking

### Team Management
- Team creation and termination
- Member suspension and reactivation
- Performance tracking
- Team-specific data access

### Notification System
- Email notifications for all major events
- Task approval/rejection notifications
- KYC verification updates
- Benefit application status updates
- Team and user status changes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation
- Review the code comments

## 🔮 Future Enhancements

- **Mobile App**: React Native or Flutter implementation
- **Real-time Notifications**: WebSocket integration
- **Advanced Analytics**: Dashboard with charts and insights
- **Integration APIs**: Connect with external HR systems
- **Multi-language Support**: Internationalization
- **Advanced Reporting**: Custom report builder
- **Workflow Automation**: Automated approval processes
- **Document OCR**: Automatic document text extraction
- **Biometric Verification**: Advanced identity verification

---

**Built with ❤️ for modern HR management**