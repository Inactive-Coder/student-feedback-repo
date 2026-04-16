# Project Report: Course Feedback Collector

---

## 1. Project Title and Objective

### 1.1 Project Title
**Course Feedback Collector:** A Full-Stack Web Application for Academic Feedback Management

### 1.2 Objective
The primary objective of the "Course Feedback Collector" project is to design and develop a complete, production-ready web application for educational institutions to systematic collect, manage, and analyze student feedback on academic courses. 

The system aims to replace manual or fragmented feedback collection mechanisms by providing a unified portal with distinct user roles (Student and Admin). The overarching goals include:
- **Streamlined Feedback Collection:** Offering students an intuitive, accessible platform to submit evaluations regarding course quality, difficulty, workload, and faculty performance.
- **Administrative Oversight:** Equipping administrators with a powerful dashboard to manage courses (create, update, delete) across different semesters and monitor aggregated feedback statistics.
- **Data-Driven Insights:** Automatically calculating average ratings and aggregating feedback metrics to help academic departments assess and improve curriculum standards.
- **Data Integrity and Security:** Ensuring that a student can only submit one feedback per course, preventing duplicate or spam submissions, and ensuring that users only have access to data corresponding to their authorization level.

---

## 2. Technologies Used

The project is built on a modern, robust tech stack utilizing industry-standard frameworks and libraries to ensure scalability, security, and an excellent user experience.

### 2.1 Backend Environment
- **Python (3.9+):** The primary programming language used for backend logic, chosen for its readability, vast ecosystem, and rapid development capabilities.
- **Django (Web Framework):** A high-level Python web framework that encourages rapid development and clean, pragmatic design. It was utilized for routing, business logic, authentication, and serving HTML templates. Django’s built-in robust authentication system handles student login, registration, and session management securely.
- **Django REST Framework (DRF):** A powerful and flexible toolkit for building Web APIs. DRF was integrated to expose RESTful endpoints (GET, POST, PUT, DELETE) handling asynchronous data operations between the frontend and the database, ensuring seamless data updates without full page reloads.

### 2.2 Database Management
- **MySQL (8.0+):** A prevalent relational database management system (RDBMS) used to store all application data including User profiles, Course details, and Feedback records. MySQL was selected for its reliability, performance with relational queries, and strong data integrity constraints critical for foreign-key mapping.

### 2.3 Frontend Environment
- **HTML5 & CSS3:** The structural and stylistic foundation of the user interfaces.
- **Bootstrap 5:** A popular CSS framework used to design a responsive, mobile-first frontend. Bootstrap components like cards, modals, grids, and navigation bars were heavily used to create a clean, modern aesthetic (e.g., in the Student and Admin dashboards).
- **JavaScript (Vanilla) & jQuery:** Used for client-side logic and DOM manipulation. 
- **AJAX (Asynchronous JavaScript and XML):** Implemented via jQuery to send and receive data from the Django REST API in the background. This powers dynamic interactions such as filtering courses by semester and submitting/editing feedback forms without refreshing the active web page.

---

## 3. System Architecture

The application is modeled around a **Client-Server Architecture** utilizing the **Model-View-Template (MVT)** architectural pattern internally provided by Django, supplemented by a **RESTful API layer**.

### 3.1 High-Level Architecture
1. **Presentation Layer (Frontend):** 
   Rendered in the browser using HTML, CSS, and Bootstrap. It captures user inputs and displays dynamic data grids and statistics.
2. **Logic / Application Layer (Backend):**
   Hosted on the server running Django. This layer acts as the bridge. It receives HTTP requests, processes them, enforces business rules and user permissions, interacts with the database, and returns responses (either rendered HTML pages or JSON payloads).
3. **Data Access Layer (Database):**
   The MySQL relational database mapping abstract models defined in Python to physical database tables.

### 3.2 Diagrammatic Representation

```text
[ Browser / Frontend Client ]  <--(HTTP/AJAX JSON)-->  [ DRF API Endpoints ]
        |                                                    |
   (HTML/CSS/JS)                                             |
        |                                                    v
[ Django Views / Template Engine ] <-------(QuerySets)-------> [ Django ORM (Models) ]
                                                                     |
                                                             (SQL Queries)
                                                                     |
                                                                     v
                                                          [ MySQL Database Server ]
```

### 3.3 REST API Layer Structure
The system offloads heavy data manipulation to dedicated API endpoints, creating a decoupled data flow. Key API responsibilities include:
- **`/api/courses/`**: Serving filtered lists of courses based on semesters via GET, and allowing Admin course creation via POST.
- **`/api/feedback/`**: Handling the CRUD (Create, Read, Update, Delete) lifecycle of a student's feedback JSON payload.
- **`/api/stats/`**: Calculating and serving real-time aggregate statistics (Total Users, Total Courses, Average Ratings) for the Admin dashboard.

---

## 4. Database Design

The relational database schema is designed to eliminate data redundancy and preserve integrity. It comprises three primary entities:

### 4.1 Entities and Relationships

**1. User Entity (Django Built-in)**
- **Attributes:** `id` (PK), `username`, `email`, `password`, `is_staff` (boolean differentiating Admins from Students).
- **Role:** Handles authentication and authorization.

**2. Course Entity**
- **Attributes:** `id` (PK), `name`, `code` (Unique), `semester` (1-8), `description`, `faculty_name`.
- **Role:** Catalog of all available academic subjects.

**3. Feedback Entity**
- **Attributes:** `id` (PK), `student` (FK -> User), `course` (FK -> Course), `faculty_name`, `rating` (1-5 scale), `comment`, `difficulty`, `workload`, `recommendation`, `submitted_at`, `updated_at`.
- **Constraints:** A unique composite constraint is applied on `(student, course)`. This guarantees that a single student user cannot submit multiple reviews for the exact same course.
- **Relationships:**
   - **One-to-Many:** One User can submit Many Feedbacks.
   - **One-to-Many:** One Course can have Many Feedbacks.

### 4.2 Entity-Relationship (ER) Diagram Synopsis

```text
┌──────────┐ 1             N ┌──────────────┐ N             1 ┌──────────────┐
│   User   │───────────────< │   Feedback   │ >───────────────│    Course    │
├──────────┤                 ├──────────────┤                 ├──────────────┤
│ id (PK)  │                 │ id (PK)      │                 │ id (PK)      │
│ username │                 │ student (FK) │                 │ code (UQ)    │
│ email    │                 │ course (FK)  │                 │ name         │
│ is_staff │                 │ rating       │                 │ semester     │
└──────────┘                 │ comment      │                 │ faculty_name │
                             │ workload     │                 └──────────────┘
                             └──────────────┘
```

---

## 5. System Workflow

The workflow of the application branches into two distinct paths depending on the authenticated user's role:

### 5.1 Student Workflow
1. **Onboarding:** The user navigates to the Registration page (`/register/`) to create a new Student account. Successful registration redirects to the login screen.
2. **Dashboard Initialization:** Upon login, the student accesses the `student_dashboard`. The system executes AJAX requests to fetch the courses corresponding to the selected semester.
3. **Feedback Submission:** The student browses available courses. By clicking "Give Feedback", a modal appears. The user evaluates parameters (Rating, Difficulty, Workload, Recommendation) and writes a review.
4. **Validation:** The application checks if the student has already reviewed the target course. If not, the application securely POSTs the data to `/api/feedback/`.
5. **Modification:** Students have a dedicated "My Feedbacks" tab where they can retrieve, update (PATCH request), or retract (DELETE request) prior submissions.

### 5.2 Admin Workflow
1. **Elevation:** Administrators are designated via Django's `createsuperuser` command or by setting the `is_staff` flag.
2. **Administrative Dashboard:** Upon login, Admins are routed to `admin_dashboard.html`.
3. **Platform Statistics:** The dashboard immediately invokes the `/api/stats/` endpoint to populate high-level KPI cards (Total Students, Total Courses, Total Feedbacks, Platform Average Rating).
4. **Course Management:** Admins view the complete curriculum. Through modals, they can inject new courses into the database, edit existing course syllabi or faculty assignments, and delete outdated courses. This utilizes the `/api/courses/` endpoints with full administrative permissions.
5. **Feedback Auditing:** An "All Feedbacks" tab allows administrators to read everything submitted across the platform to supervise course quality, identify trends, and intervene if inappropriate content is detected.

---

## 6. Implementation Security and Integrity

Significant emphasis was placed on ensuring application security:
- **CSRF Protection:** Django’s Cross-Site Request Forgery tokens are mandated on all forms and embedded in AJAX headers for POST, PUT, DELETE requests.
- **Session Authentication:** Ensures that REST APIs cannot be tampered with via unauthorized external clients.
- **Object-Level Permissions:** While reading the list of courses is available to authenticated students, backend permissions (e.g., Django REST Framework's `IsAdminUser`) explicitly block students from calling course creation/deletion endpoints.
- **Data Validation at the ORM Layer:** By declaring choices (e.g. `RATING_CHOICES` from 1-5, `WORKLOAD_CHOICES`) strictly in the Django `models.py` file, the backend guarantees no malformed or injected out-of-bounds parameters can corrupt the database, regardless of frontend bypass attempts.

---

## 7. Conclusion

The "Course Feedback Collector" serves as a robust prototype for an educational IT tool. By leveraging the fast development pipeline of Django combined with the asynchronous, responsive capabilities of DRF and AJAX, it provides a smooth, modern user experience. The strict separation of user roles and API-based data handling form a solid template for future expansions—such as integrating machine learning for sentiment analysis on comments or automated faculty alerts for low-rated courses.
