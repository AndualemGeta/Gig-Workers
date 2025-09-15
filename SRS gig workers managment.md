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
4. Non-Functional Requirements
   NFR1: System must support 1000+ concurrent users
   NFR2: Backend uptime must be 99.9%
   NFR3: Response time < 2 seconds for any API call
   NFR4: Secure data transmission using HTTPS
   NFR5: Role-based access control at all entry points
   NFR6: Mobile app must support Android 8+ & iOS 13+

5. System Workflows
    **Workflow 1: User and Team Creation**
   
   - Admin Creates Team and Team Leader
   1. Admin logs into the Web Portal
   
   2. Navigates to Team Management ? Create Team
   
   3. Enters team details (name, department, description).
   
   4. Assigns a Team Leader (creates user account for leader)
   
   5. System sends login credentials
   - Team Leader Registers Gig workers
   1. Team Leader logs into the Web Portal
   
   2. Navigate to Workers Management ? Add Gig Workers.
   
   3. Fills in Gig Workers Profile (KYC):

                           Full Name

                           Contact Details (phone, Email)

                           Address

                           Government ID Number (passport, national ID, etc.)

                           Skills & role in the team

                           Bank/Payment Details (optional for benefits)

4. Upload supporting documents (ID proof, certificates, photograph)

5. Submits Registration.
   
   - System Verification
   1. System validates mandatory fields and file formats.
   
   2. If verification passes ? Gig Workers account created.
   
   3. If missing data ? system prompts Team Leader to complete KYC.
   
   4. Gig Workers receives credentials (via email/ SMS) to log into Mobile App. 
   
   **Workflow 2: Gig Workers Task Submission**
   
   1. Gig Workers logs in on mobile app
   
   2. Selects �Submit Task�
   
   3. Enters task details
   
   4. Submits task
   
   5. Task is saved as pending and visible to Team Leader
   
   **Workflow 3: Task Review and Approval**
   
   1. Team Leader logs in on Web Portal
   
   2. Views list of pending tasks
   
   3. Approves or rejects with feedback
   
   4. System updates task status
   
   5. Notification sent to Gig Workers
   
   **Workflow 4: Score Update**
   
   1. On approval, score is updated based on task & feedback
   
   2. System recalculates cumulative score
   
   3. Gig Workers can view updated score on mobile app
   
   **Workflow 5: Benefit Eligibility**
   
   1. Scheduled process evaluates Gig Workers weekly
   
   2. Compares score + tenure against rules
   
   3. Updates benefit eligibility status
   
   4. Admin can override if needed
   
   5. Gig Workers can view eligible benefits
   
   **Workflow 6: Termination Process**
   
   1. Admin terminates a Team via the web portal, selecting the target team.
   
   2. System checks active gig workers in that team and marks them as Inactive.
   
   3. Team is marked Terminated, and all linked accounts are deactivated.
   
   4. Team Leader can suspend a gig worker (due to irregular actions).
   
   5. Suspended gig workers lose access to task reporting but remain in the system.
   
   6. Team Leader decides whether to reinstate (Active) or terminate (permanent deactivation).
   
   7. System logs decisions & notifies all affected users (Team Leader, gig worker, Admin).
      
      

6. Technology Stack (Proposed)
   Frontend (Web): React.js + Tailwind CSS
   Backend: Node.js with Express or Django
   Mobile App: Flutter / React Native
   Database: PostgreSQL / MongoDB
   Authentication: JWT + Role-based access
   Hosting: AWS / Firebase / Heroku

7. Assumptions
* Gig Workers needs to be registered by their Team Leaders
* Team have to be created by Admin
* Gig Workers belong to specific teams managed by Team Leaders.
* Only approved tasks contribute to scores.
* Score thresholds for benefits are defined and configurable.
* Each benefit type has specific rules that can change over time.
8. Use Case 1: User Registration (Team & Gig Workers Onboarding with KYC)
   **Actors**
* Admin (primary actor for team creation)
* Team Leader (primary actor for Gig workers� registration)
* Gig Workers (receives account access)
* System (HRMS) (validates, stores data, and issues credentials)
  **Preconditions**
* Admin must be logged into Web Portal.
* Team Leader must be assigned by Admin before Gig Workers registration.
* Gig Workers KYC details must be available.
  **Main Flow**
1. Admin logs into Web Portal.
2. Admin selects **Create Team** and enters team details.
3. Admin assigns a Team Leader to the team.
4. System creates the team and Team Leader account, then notifies the Team Leader.
5. Team Leader logs into the web Portal.
6. Team Leader selects Register Gig Worker.
7. Team Leader fills in Gig workers KYC:
* Full name, contact info, address
* Government ID and document uploads
* Skills and assigned role
* Bank/payment details
8. System validates submitted data.
* If details are incomplete, Team Leader is prompted to correct them.
* If valid, system creates Gig workers account.
9. System Sends login credentials to the Gig Workers (vis email/SMS)
10. Gig workers installs the Mobile App and logs in with provided credentials.
    Alternative Flows
* Invalid KYC submission: Missing mandatory details ? System rejects and prompts Team 
  Leader to re-submit
* Duplicate Gig Workers: If ID/email already exists ? System prevents duplicate 
  registration.
* Admin edits/deletes Team: If the Admin deletes a team, all associated gig workers become 
  inactive.
  Post conditions
* A new Team is created with a Team Leader assigned.
* Gig workers account is created and linked to the team.
* Gig Workers receives system access to the Mobile App.
  9. Use Case 2: Gig Workers Task Reporting & Approval
     Actors
* Gig Workers (primary actor) � Reports daily/weekly tasks via mobile app.
* Team Leader/Admin (secondary actor) � Reviews, approves/rejects tasks, assigns scores, 
  and manages benefits.
* System (HRMS) � Validates entries, stores data, calculates eligibility, and notifies users.
  Preconditions
* Gig Workers must be registered and logged into the mobile app.
* Team Leader/Admin must be registered and logged into the web portal.
* Tasks reporting window is open (as per organizational policy).
  Main Flow
1. Gig Workers opens the mobile application.
2. Gig Workers selects �Report Task�.
3. Gig Workers enters: Task description, Time spent / effort (hours, milestones), Evidence 
   (attachments/screenshots, if required)
4. Gig Workers submits the task report.
5. System (HRMS) stores the task and notifies the assigned Team Leader/Admin.
6. Team Leader/Admin logs into the web portal.
7. Team Leader views a list of pending task reports.
8. Team Leader reviews task details and evidence.
9. Team Leader chooses to Approve or Reject the task.
10. If approved, a score is assigned (e.g., performance points).
11. If rejected, feedback is sent to Gig Workers.
12. System updates Gig Worker�s score and recalculates benefit eligibility.
13. Gig Workers receives notification of approval/rejection and updated score.
    **Alternative Flows**
* Invalid Task Submission: If mandatory fields (e.g., description, time) are missing, the system 
  prompts the Gig Workers to complete before submission.
* Team Leader Rejects Task: System sends rejection notification with comments.
* Late Submission: System may flag/report late entries to Team Leader.
  Post conditions
* Gig Worker�s task is recorded in the system.
* Team Leader�s decision (approve/reject) is logged.
* Gig Worker�s performance score and benefit eligibility are updated accordingly.
  10. Use Case 3: Team & Gig Worker Termination
      Actors
* Admin (Primary for team termination)
* Team Leader (Primary for gig worker suspension/termination)
* Gig Workers (receives status updates/notifications)
* System (HRMS) (Validates, updates statuses, and sends notifications)
  Use Case 3.1: Termination of Team (by Admin)
  Preconditions
* Admin is logged into the Web Portal.
* Team exists in the system.
  Main Flow
1. Admin navigates to Team management ? Terminate Team.
2. Select the target Team.
3. System checks if the team has active gig workers:
* If gig workers exist, system marks them as Inactive.
4. Admin confirms termination.
5. System:
* Marks team as Terminated
* Updates gig workers accounts as Inactive.
* Sends notifications to Team Leader and all gig workers.
  Alternative Flows
* Cancellation: Admin cancels termination ? No changes made.
* Already Terminated Team: System prevents duplicate action.
  Post conditions
* Team is marked Terminated
* All gig workers under that team are marked Inactive.
* Notifications delivered.
  Use Case 3.2: Termination of Gig Workers (by Team Leader)
  Preconditions
* Team Leader is logged into the web Portal.
* Gig Workers exists in the Team.
  Main Flow
1. Team Leader navigates to Gig Workers Management.
2. Selects a Gig worker flagged for irregular actions.
3. Applies Suspend Status
* System marks the gig workers as Suspended.
* Gig Workers loses access to Mobile App task reporting.
* Notification sent to gig workers.
4. After Review, Team Leader decides:
* Reinstate gig workers ? Status changed back Active.
* Terminate gig workers ? Account permanently Deactivated.
5. System:
* Logs reason for suspension/termination.
* Notifies Gig workers of final decision.
  Alternative Flows
* Invalid Suspension: If Gig workers already suspended, system prevents duplicate action.
* Appeal/Reversal: Admin may Override and reinstate Suspended Gig workers.
  Post-Conditions
* Gig workers is either Active, Suspended, or Terminated depending on decision.
* Status history logged in the system.
* Notifications sent.
