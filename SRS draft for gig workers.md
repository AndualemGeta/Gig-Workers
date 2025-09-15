Requirement Overview of a Gig Workers HR Management System

1. Introduction
   1.1 Purpose
   The purpose of this document is to outline the requirements for developing a Gig Workers HR 
   Management System, which includes: 
   * A Mobile Application for Gig Workers to report tasks.
   * A Web Portal for team leaders/admins to approve tasks, manage scoring, and determine 
     benefit eligibility.
     1.2 Scope
     The system will manage:
   * Gig Workers profiles
   * Task submissions
   * Task approvals
   * Score calculation
   * Eligibility for benefits (Loan, Promotion, Bonus)
     Users:
   * Gig Workers (Mobile App)
   * Team Leader (Web Portal)
   * Admin (Web Portal)

2. Overall Description
   2.1 Product Perspective
   The system consists of:
* A RESTful API backend to serve both the web and mobile clients

* A mobile app for Gig Workers

* A web portal for management
  2.2 Product Functions

* User Authentication 

* Task Reporting & Approval Workflow

* Score Calculation & Tracking

* Benefit Eligibility Engine

* Notifications & Status Updates
  2.3 User Classes & Characteristics
  User Role
  Platform
  Permissions
  Gig Workers
  Mobile App
  Submit tasks, view scores, check benefits
  Team Leader
  Web Portal
  Approve/reject tasks, give feedback, score
  Admin
  Web Portal
  Full access to data and configurations
3. System Features

3.1 User Authentication
Description: Allow users to log in securely via email/password or OTP.
Actors: All users
Platform: Mobile App & Web Portal
Functional Requirements:

* FR1.1: Users must register/login using email/password.
* FR1.2: Token-based authentication using JWT.
* FR1.3: Role-based access control.

3.2 Gig Workers Task Reporting
Description: Gig Workers submit daily/weekly task reports.
Actors: Gig Workers
Platform: Mobile App
Functional Requirements:

* FR2.1: Create task report (title, description, duration, date)
* FR2.2: View submission history
* FR2.3: Edit pending tasks before approval
* FR2.4: Receive status updates (approved/rejected)

3.3 Task Approval Workflow
Description: Team leaders review and approve submitted tasks.
Actors: Team Leader
Platform: Web Portal
Functional Requirements:

* FR3.1: View all pending tasks by Gig Workers in team
* FR3.2: Approve or reject task with optional feedback
* FR3.3: View task history by Gig Workers
* FR3.4: Notification to Gig Workers on status change

3.4 Scoring Engine
Description: Calculate and assign performance scores based on tasks and feedback.
Actors: System, Team Leader
Platform: Web Portal (View), Mobile App (View only)
Functional Requirements:

* FR4.1: Auto-calculate score based on: 
  o    Task volume
  o    Task approval rate
  o    Feedback rating
  o    Punctuality
* FR4.2: Manual adjustment by Admin or Team Leader
* FR4.3: Score dashboard for each Gig Workers

3.5 Benefit Eligibility Evaluation
Description: Determine benefit eligibility based on scores and tenure.
Actors: Admin, Gig Workers
Platform: Web Portal (Admin), Mobile App (Gig Workers)
Functional Requirements:

* FR5.1: Eligibility rules per benefit
* FR5.2: Automated benefit evaluation (daily/weekly job)
* FR5.3: Display benefit eligibility in UI
* FR5.4: Allow admin to override decisions

3.6 Notifications
Description: Inform users of task updates, approvals, scores, or benefits.
Functional Requirements:

* FR6.1: Push notification in mobile app
* FR6.2: Email notification on approval/benefit changes

3.7 Admin Features
Platform: Web Portal
Functional Requirements:

* FR7.1: Create/Edit/Delete Users (Gig Workers/Team Leader)
* FR7.2: View system-wide dashboards
* FR7.3: Configure scoring weights & eligibility rules
* FR7.4: Export reports (CSV/PDF)

-- 4. Non-Functional Requirements
ID
Requirement
NFR1
System must support 1000+ concurrent users
NFR2
Backend uptime must be 99.9%
NFR3
Response time < 2 seconds for any API call
NFR4
Secure data transmission using HTTPS
NFR5
Role-based access control at all entry points
NFR6
Mobile app must support Android 8+ & iOS 13+

-- 5. System Workflows

- Workflow 1: Gig Workers Task Submission
1. Gig Workers logs in on mobile app
2. Selects "Submit Task"
3. Enters task details
4. Submits task
5. Task is saved as pending and visible to Team Leader
- Workflow 2: Task Review and Approval
1. Team Leader logs in on Web Portal
2. Views list of pending tasks
3. Approves or rejects with feedback
4. System updates task status
5. Notification sent to Gig Workers
- Workflow 3: Score Update
1. On approval, score is updated based on task & feedback
2. System recalculates cumulative score
3. Gig Workers can view updated score on mobile app
- Workflow 4: Benefit Eligibility
1. Scheduled process evaluates Gig Workers weekly
2. Compares score + tenure against rules
3. Updates benefit eligibility status
4. Admin can override if needed
5. Gig Workers can view eligible benefits
   
   

6. Technology Stack (Proposed)
   Component
   Tech
   Frontend (Web)
   React.js + Tailwind CSS
   Backend
   Node.js with Express or Django
   Mobile App
   Flutter / React Native
   Database
   PostgreSQL / MongoDB
   Authentication
   JWT + Role-based access
   Hosting
   AWS / Firebase / Heroku
   7. Assumptions
   * Gig Workers belong to specific teams managed by Team Leaders.
   * Only approved tasks contribute to scores.
   * Score thresholds for benefits are defined and configurable.
   * Each benefit type has specific rules that can change over time.
   8. Glossary
      Term
      Definition
      Gig Workers
      Contracted worker reporting tasks
      Task
      A work unit reported by a Gig Workers
      Score
      A performance metric calculated by the system
      Benefit
      A company offering like loan, promotion, bonus
