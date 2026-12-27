# Customer Support Ticket Management System

A comprehensive, professional web-based customer support ticket management system built with React.js frontend and Spring Boot backend, following the Software Requirements Specification (SRS). Features modern UI/UX design with professional styling and enhanced user experience.

## ✨ Enhanced Features

### 🎨 Professional UI/UX
- **Modern Design System** - Professional gradient backgrounds, glass morphism effects, and smooth animations
- **Responsive Layout** - Fully responsive design that works seamlessly across all devices
- **Interactive Components** - Hover effects, loading states, and smooth transitions
- **Professional Typography** - Clean, readable fonts with proper hierarchy
- **Consistent Styling** - Unified design language throughout the application

### 🔐 Core Functionality
- **User Authentication & Authorization** - JWT-based authentication with role-based access control
- **Ticket Management** - Complete ticket lifecycle management (New → In Progress → Resolved → Closed)
- **Role-Based Dashboards** - Separate, beautifully designed interfaces for Customers, Agents, and Admins
- **Knowledge Base** - Self-service articles with advanced search functionality
- **Real-time Status Tracking** - Track ticket progress and history with visual indicators
- **User Management** - Admin interface for managing users and roles
- **Professional Forms** - Enhanced form designs with validation and user feedback

### 👥 User Roles
- **Customer** - Create and track tickets, access knowledge base, professional dashboard
- **Agent** - Manage assigned tickets, update status, add responses, comprehensive ticket overview
- **Admin** - Full system access, user management, analytics, knowledge base management, system overview

## 🛠 Technology Stack

### Frontend
- **React.js 19.1.1** - Modern React with hooks and functional components
- **Tailwind CSS 4.1.13** - Utility-first CSS framework with custom design system
- **React Router 7.8.2** - Client-side routing with protected routes
- **Axios 1.11.0** - HTTP client for API communication
- **Professional Animations** - Custom CSS animations and transitions
- **Responsive Design** - Mobile-first approach with breakpoint optimization

### Backend
- **Spring Boot 3.5.5** - Enterprise-grade Java framework
- **Spring Security** - Comprehensive security framework with JWT
- **JPA/Hibernate** - Object-relational mapping and database operations
- **MySQL 8.x** - Robust relational database
- **BCrypt** - Secure password hashing
- **RESTful API Design** - Clean, well-documented API endpoints

## Setup Instructions

### Prerequisites
- Node.js 16+ and npm
- Java 17+
- MySQL 8.x
- Maven 3.6+

### Database Setup
1. **Create MySQL Database** (`ADP_Project`) and run the versioned SQL scripts in `springapp/db/migrations/`:
   - `001_initial_schema.sql` (creates all 7 tables if missing)
   - `002_seed_reference_data.sql` (seeds required categories and priorities idempotently)
   - `003_add_resolved_at_column.sql` (existing databases only, if missing `resolved_at`)
   - `004_runtime_least_privilege_user.sql` (template for creating a least-privilege runtime DB user)
2. Production runs with `spring.jpa.hibernate.ddl-auto=none`, `spring.jpa.generate-ddl=false`, and `spring.jpa.show-sql=false`.

### Environment Variables (Backend)
Copy placeholders from `springapp/.env.example` and configure them in your shell or hosting platform (Render):

| Variable | Required | Description |
|----------|----------|-------------|
| `DB_URL` | Yes | JDBC URL (e.g., `jdbc:mysql://<host>:4000/ADP_Project?sslMode=VERIFY_IDENTITY&enabledTLSProtocols=TLSv1.2,TLSv1.3`) |
| `DB_USERNAME` | Yes | Least-privilege runtime DB username |
| `DB_PASSWORD` | Yes | Runtime DB password |
| `JWT_SECRET` | Yes | Strong random secret (at least 32 bytes / 256 bits for HS256) |
| `FRONTEND_URL` | No (defaults provided) | Comma-separated explicit frontend origins (whitespace and trailing slashes normalized; wildcards rejected). Defaults to `https://customer-support-kk.vercel.app,http://localhost:3000,http://127.0.0.1:3000`. |
| `PORT` | No | Server port (defaults to `8080`) |
| `INITIAL_ADMIN_EMAIL` | Optional | One-time idempotent initial Admin email |
| `INITIAL_ADMIN_PASSWORD` | Optional | One-time initial Admin password (min 8 chars; remove after first login) |
| `INITIAL_ADMIN_NAME` | Optional | Display name for the initial Admin |

### Environment Variables (Frontend)
Copy placeholders from `reactapp/.env.example` and configure them in Vercel:

| Variable | Description |
|----------|-------------|
| `REACT_APP_API_URL` | Deployed backend base URL (production: `https://customer-support-backend-yjmo.onrender.com`; defaults to `http://localhost:8080` locally) |

### Backend Setup (Local)
1. Navigate to the `springapp` directory:
   ```bash
   cd springapp
   ```
2. Export `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET` (and optionally `DB_URL`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`).
3. Run with the explicit `local` profile:
   ```bash
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=local
   ```
4. The backend will start on `http://localhost:8080` (health check: `GET /health`).

### Frontend Setup (Local)
1. Navigate to the `reactapp` directory:
   ```bash
   cd reactapp
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm start
   ```
4. The frontend will start on `http://localhost:3000`.

### 🎉 Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8080
- **Login with default users** (see table above)
- **Experience the professional interface** immediately

## 🚀 Quick Start

### Initial Admin Provisioning

No default user accounts or hardcoded passwords exist in the repository.

- **Public registration** (`POST /auth/register`) creates **CUSTOMER** accounts only.
- To provision the first **ADMIN** account safely, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (at least 8 characters) in the environment before starting the backend. Provisioning is idempotent and will not overwrite an existing account. Remove `INITIAL_ADMIN_PASSWORD` after verifying login.
- Authenticated **Admins** create **Agent** (and other user) accounts via **User Management**.

### 🎯 Key Features by Role

#### Customer Dashboard
- **Professional Interface** - Clean, intuitive design with gradient headers
- **Ticket Creation** - Enhanced form with category selection and priority levels
- **Ticket Tracking** - Visual status indicators and progress tracking
- **Knowledge Base Access** - Search and browse help articles

#### Agent Dashboard
- **Comprehensive Overview** - Statistics cards with real-time data
- **Advanced Filtering** - Search and filter tickets by multiple criteria
- **Professional Table Design** - Enhanced ticket display with action buttons
- **Ticket Assignment** - One-click assignment and status updates

#### Admin Dashboard
- **System Analytics** - Complete overview with statistics and charts
- **User Management** - Create and manage user accounts
- **Knowledge Base Management** - Add and edit help articles
- **System Monitoring** - Track system performance and usage

## Cloud Deployment

- **Frontend (Vercel Hobby):** Production URL: `https://customer-support-kk.vercel.app`. Set Root Directory to `reactapp`, set `REACT_APP_API_URL=https://customer-support-backend-yjmo.onrender.com`, and deploy. `reactapp/vercel.json` handles React Router SPA rewrites.
- **Backend (Render Free Docker):** Production URL: `https://customer-support-backend-yjmo.onrender.com`. Set Root Directory to `springapp`, configure Docker runtime (`springapp/Dockerfile` builds with Java 17 and runs as non-root user), set Health Check Path to `/health` (readiness probe at `/health/ready`), and configure `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and optionally `FRONTEND_URL`.
- **CORS Policy:** Centralized in `SecurityConfig.java` with no controller-level `@CrossOrigin` annotations. Default allowed origins are `https://customer-support-kk.vercel.app`, `http://localhost:3000`, and `http://127.0.0.1:3000`. Overriding `FRONTEND_URL` normalizes whitespace and trailing slashes, deduplicates entries, and rejects empty or wildcard (`*`) origins; untrusted browser origins are rejected.
- **Root Path Behavior:** `GET /` on the backend returns `404 Not Found` without weakening authentication or authorization rules.
- **Database (TiDB Cloud Starter):** Create `ADP_Project`, run migrations from `springapp/db/migrations/` with an admin account, then run the backend with a least-privilege runtime account over TLS.

## API Endpoints

### Health
- `GET /health` - Lightweight public liveness check (`{"status":"UP"}`)
- `GET /health/ready` - Public database readiness check (`200 UP` or `503 DOWN`)
- `GET /` - Returns `404 Not Found` (no landing page exposed on backend)

### Authentication
- `POST /auth/login` - User login
- `POST /auth/register` - Public customer registration (`CUSTOMER` only)

### Tickets
- `GET /api/tickets/fetchTicketsdetails` - Get tickets (`ADMIN`: all, `AGENT`: assigned + unassigned)
- `GET /api/tickets/my` - Get customer's tickets (`CUSTOMER`)
- `POST /api/tickets` - Create new ticket (`CUSTOMER`)
- `GET /api/tickets/{id}` - Get ticket details (ownership/assignment enforced)
- `PUT /api/tickets/{id}` - Update ticket (`ADMIN` or assigned `AGENT`)
- `PUT /api/tickets/{id}/assign` - Assign ticket (`ADMIN` or self-assign by `AGENT`)
- `PUT /api/tickets/{id}/status` - Update ticket status (role/ownership/assignment enforced)
- `PUT /api/tickets/updateTicketAssign/{id}/unassign` - Unassign ticket while preserving responses
- `POST /api/tickets/{id}/responses` - Add response (ownership/assignment enforced)
- `DELETE /api/tickets/{id}` - Delete ticket and dependent responses/attachments (`ADMIN`)

### Configuration
- `GET /api/config/categories` - Get ticket categories (authenticated)
- `POST /api/config/categories` - Create ticket category (`ADMIN`)
- `GET /api/config/priorities` - Get ticket priorities (authenticated)
- `POST /api/config/priorities` - Create ticket priority (`ADMIN`)

### Knowledge Base
- `GET /api/kbArticles/fetchKbArticlesdetails` - Get all articles (authenticated)
- `GET /api/kbArticles/{id}` - Get article by ID (authenticated)
- `POST /api/kbArticles/insertKbArticlesdata` - Create article (`ADMIN`)
- `PUT /api/kbArticles/updateKbArticlesdata/{id}` - Update article (`ADMIN`)
- `DELETE /api/kbArticles/deleteKbArticlesdata/{id}` - Delete article (`ADMIN`)

### User Management (Admin only)
- `GET /api/users/fetchUsersdetails` - Get all users
- `GET /api/users/{id}` - Get user by ID
- `POST /api/users/insertUsersdata` - Create user (including `AGENT`)
- `PUT /api/users/updateUsersdata/{id}` - Update user
- `DELETE /api/users/deleteUsersdata/{id}` - Delete user

### Reports (Admin only)
- `GET /api/reports/status-breakdown` - Ticket counts by status
- `GET /api/reports/resolution-time` - Average resolution time based on `resolved_at`
- `GET /api/reports/agent-performance` - Assigned/resolved ticket metrics per agent

## 📁 Enhanced Project Structure

```
CustomerSupportChat/
├── reactapp/                           # React Frontend (Professional UI)
│   ├── src/
│   │   ├── components/                 # Reusable UI Components
│   │   │   ├── DashboardLayout.js     # Professional layout with navigation
│   │   │   └── ProtectedRoute.js      # Route protection component
│   │   ├── pages/                     # Enhanced Page Components
│   │   │   ├── Login.js              # Professional login with animations
│   │   │   ├── Register.js           # Enhanced registration form
│   │   │   ├── CustomerDashboard.js  # Modern customer interface
│   │   │   ├── AgentDashboard.js     # Comprehensive agent dashboard
│   │   │   ├── AdminDashboard.js     # Complete admin overview
│   │   │   ├── CreateTicket.js       # Professional ticket creation
│   │   │   ├── TicketDetails.js      # Enhanced ticket view
│   │   │   ├── KnowledgeBase.js      # Modern knowledge base
│   │   │   └── UserManagement.js     # User administration
│   │   ├── context/                   # State Management
│   │   │   └── AuthContext.js        # Authentication context
│   │   ├── util/                     # API Services & Utilities
│   │   │   ├── api.js                # Axios configuration
│   │   │   ├── authService.js        # Authentication services
│   │   │   ├── ticketService.js      # Ticket management API
│   │   │   ├── userService.js        # User management API
│   │   │   ├── configService.js      # Configuration API
│   │   │   └── kbService.js          # Knowledge base API
│   │   ├── index.css                 # Enhanced CSS with design system
│   │   ├── App.js                    # Main application component
│   │   └── index.js                  # Application entry point
│   ├── public/                       # Static Assets
│   ├── tailwind.config.js           # Tailwind CSS configuration
│   ├── postcss.config.js            # PostCSS configuration
│   └── package.json                  # Dependencies and scripts
├── springapp/                        # Spring Boot Backend
│   └── src/main/java/org/example/customersupportchat/
│       ├── config/                   # Configuration Classes
│       │   ├── SecurityConfig.java   # Security configuration
│       │   ├── JwtUtil.java         # JWT utility class
│       │   ├── JwtAuthFilter.java   # JWT authentication filter
│       │   └── DataInitializer.java # Sample data initialization
│       ├── controller/               # REST Controllers
│       │   ├── AuthController.java   # Authentication endpoints
│       │   ├── TicketsController.java# Ticket management API
│       │   ├── UsersController.java  # User management API
│       │   ├── ConfigController.java # Configuration API
│       │   └── KbArticlesController.java # Knowledge base API
│       ├── entity/                   # JPA Entities
│       │   ├── UsersEntity.java     # User entity with roles
│       │   ├── TicketsEntity.java   # Ticket entity with status
│       │   ├── CategoryEntity.java  # Ticket categories
│       │   ├── PriorityEntity.java  # Ticket priorities
│       │   ├── ResponsesEntity.java # Ticket responses
│       │   ├── AttachmentsEntity.java# File attachments
│       │   └── KbArticlesEntity.java# Knowledge base articles
│       ├── repository/               # Data Repositories
│       ├── service/                  # Business Logic Services
│       ├── dto/                      # Data Transfer Objects
│       └── CustomerSupportChatApplication.java # Main application
├── README.md                         # Enhanced documentation
└── TODO.md                          # Development roadmap
```

## 🏗 Architecture & Implementation

### 🔒 Security Features
- **JWT Authentication** - Stateless, secure token-based authentication
- **BCrypt Hashing** - Industry-standard password encryption
- **Role-Based Access Control** - Granular permissions system
- **CORS Configuration** - Secure cross-origin request handling
- **Input Validation** - Comprehensive client and server-side validation

### 🗄 Database Design
- **Normalized Schema** - Efficient, scalable database structure
- **Foreign Key Relationships** - Data integrity and consistency
- **Enum Types** - Type-safe status and role definitions
- **Automatic Timestamps** - Audit trail for all records
- **Sample Data** - Pre-populated with realistic test data

### ⚛️ Frontend Architecture
- **Component-Based Design** - Reusable, maintainable React components
- **Protected Routes** - Role-based route protection
- **Context API** - Centralized state management
- **Custom Hooks** - Reusable business logic
- **Error Boundaries** - Graceful error handling

### 🎨 Professional UI/UX Design
- **Design System** - Consistent visual language and components
- **Gradient Backgrounds** - Modern, professional aesthetic
- **Glass Morphism** - Contemporary UI effects
- **Micro-Interactions** - Smooth animations and transitions
- **Loading States** - Professional loading indicators
- **Status Badges** - Color-coded status indicators
- **Professional Cards** - Elevated, shadow-based layouts
- **Responsive Grid** - Adaptive layouts for all screen sizes

## 💡 Development Highlights

### Code Quality
- **RESTful API Design** - Clean, predictable API endpoints
- **Modern React Patterns** - Hooks, functional components, and best practices
- **Error Handling** - Comprehensive error management and user feedback
- **Type Safety** - Proper data validation and type checking
- **Code Organization** - Well-structured, maintainable codebase

### Performance Optimizations
- **Lazy Loading** - Optimized component loading
- **Efficient Rendering** - Minimized re-renders and optimized updates
- **Responsive Images** - Optimized asset delivery
- **Caching Strategies** - Efficient data caching and management

### Professional Features
- **Enhanced Forms** - Professional form design with validation
- **Advanced Search** - Powerful search and filtering capabilities
- **Status Management** - Visual status tracking and updates
- **Professional Tables** - Enhanced data display with sorting and filtering
- **Dashboard Analytics** - Real-time statistics and insights

## 🚀 Future Enhancements

### Planned Features
- **Email Notifications** - Automated email alerts for ticket updates
- **File Attachments** - Support for file uploads and attachments
- **Advanced Analytics** - Detailed reporting and business intelligence
- **Real-time Updates** - WebSocket integration for live updates
- **Mobile App** - Native mobile application
- **API Integration** - Third-party system integrations
- **Advanced Search** - Full-text search with filters
- **Workflow Automation** - Automated ticket routing and responses

### Technical Improvements
- **Microservices Architecture** - Scalable service-oriented design
- **Docker Containerization** - Simplified deployment and scaling
- **CI/CD Pipeline** - Automated testing and deployment
- **Performance Monitoring** - Application performance insights
- **Security Enhancements** - Advanced security features and monitoring

## 📸 Screenshots

### Professional Login Interface
- Modern gradient background with glass morphism effects
- Clean, intuitive form design with proper validation
- Professional branding and visual hierarchy

### Enhanced Dashboards
- **Customer Dashboard**: Clean ticket overview with professional cards
- **Agent Dashboard**: Comprehensive statistics and advanced filtering
- **Admin Dashboard**: Complete system overview with analytics

### Professional Components
- **Ticket Creation**: Enhanced forms with category and priority selection
- **Ticket Details**: Comprehensive ticket view with response history
- **Knowledge Base**: Modern article browsing with advanced search
- **User Management**: Professional user administration interface

## 🎯 Key Improvements Made

### Visual Enhancements
- ✅ Professional gradient backgrounds and glass effects
- ✅ Enhanced typography and visual hierarchy
- ✅ Consistent design system with professional color palette
- ✅ Smooth animations and micro-interactions
- ✅ Professional loading states and error handling

### User Experience
- ✅ Intuitive navigation with role-based menus
- ✅ Enhanced form designs with better validation feedback
- ✅ Professional status badges and indicators
- ✅ Improved responsive design for all devices
- ✅ Better accessibility and usability

### Functionality
- ✅ Enhanced dashboard with real-time statistics
- ✅ Advanced search and filtering capabilities
- ✅ Professional ticket management interface
- ✅ Comprehensive knowledge base with search
- ✅ Improved error handling and user feedback

## 📄 License

This project is developed as part of an academic assignment following the provided Software Requirements Specification (SRS). Enhanced with professional UI/UX design and modern development practices.

---

**Built with ❤️ using React.js, Spring Boot, and modern web technologies**