# Course Feedback Collector

A full-stack web application for collecting and managing course feedback, built with **Django**, **MySQL**, **Django REST Framework**, **Bootstrap 5**, and **jQuery/AJAX**.

---

## 📁 Project Structure

```
feedback miki ananya/
├── manage.py                         # Django entry point
├── requirements.txt                  # Python dependencies
├── README.md
│
├── feedback_collector/               # Project configuration
│   ├── __init__.py
│   ├── settings.py                   # Database, apps, REST config
│   ├── urls.py                       # Root URL routing
│   ├── wsgi.py
│   └── asgi.py
│
└── feedback/                         # Main application
    ├── __init__.py
    ├── apps.py
    ├── models.py                     # Course & Feedback models
    ├── admin.py                      # Django admin registration
    ├── forms.py                      # Registration form
    ├── serializers.py                # DRF serializers
    ├── views.py                      # Page views (login, register, dashboard)
    ├── api_views.py                  # REST API views
    ├── urls.py                       # Page URL patterns
    ├── api_urls.py                   # API URL patterns
    ├── migrations/
    ├── templates/feedback/
    │   ├── base.html                 # Base template (CDN links)
    │   ├── login.html                # Login page
    │   ├── register.html             # Registration page
    │   ├── student_dashboard.html    # Student dashboard
    │   └── admin_dashboard.html      # Admin dashboard
    └── static/feedback/
        ├── css/style.css             # Custom styles
        └── js/main.js                # jQuery + AJAX logic
```

---

## 🧱 Database Design (ER Diagram)

```
┌──────────┐       ┌──────────────┐       ┌──────────────┐
│   User   │       │    Course    │       │   Feedback   │
│ (Django) │       │              │       │              │
├──────────┤       ├──────────────┤       ├──────────────┤
│ id (PK)  │       │ id (PK)      │       │ id (PK)      │
│ username │       │ name         │       │ student (FK) │──→ User
│ email    │       │ code (UQ)    │       │ course (FK)  │──→ Course
│ password │       │ semester     │       │ faculty_name │
│ is_staff │       │ description  │       │ rating (1-5) │
│ ...      │       │ faculty_name │       │ comment      │
└──────────┘       └──────────────┘       │ difficulty   │
                                          │ workload     │
                                          │ recommendation│
                                          │ submitted_at │
                                          │ updated_at   │
                                          └──────────────┘

Relationships:
  • User 1 ──→ N Feedback   (one student can give many feedbacks)
  • Course 1 ──→ N Feedback  (one course can have many feedbacks)
  • (student, course) is UNIQUE — one feedback per student per course
```

---

## 🔌 REST API Endpoints

| Method | Endpoint                    | Description                  | Access     |
|--------|-----------------------------|------------------------------|------------|
| GET    | `/api/courses/?semester=X`  | List courses (filter by sem) | Auth       |
| POST   | `/api/courses/`             | Create course                | Admin      |
| GET    | `/api/courses/<id>/`        | Course detail                | Auth       |
| PUT    | `/api/courses/<id>/`        | Update course                | Admin      |
| DELETE | `/api/courses/<id>/`        | Delete course                | Admin      |
| POST   | `/api/feedback/`            | Submit feedback              | Auth       |
| GET    | `/api/feedback/user/`       | Current user's feedbacks     | Auth       |
| GET    | `/api/feedback/all/`        | All feedbacks                | Admin      |
| GET    | `/api/feedback/<id>/`       | Feedback detail              | Owner/Admin|
| PATCH  | `/api/feedback/<id>/`       | Update feedback              | Owner      |
| DELETE | `/api/feedback/<id>/`       | Delete feedback              | Owner/Admin|
| GET    | `/api/stats/`               | Dashboard statistics         | Auth       |

---

## ⚙️ Setup Instructions

### 1. Prerequisites
- Python 3.9+
- MySQL 8.0+
- pip

### 2. Create MySQL Database

Open MySQL shell and run:
```sql
CREATE DATABASE feedback_collector CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

> Update `feedback_collector/settings.py` → `DATABASES` with your MySQL username/password if different from root.

### 3. Create Virtual Environment
```bash
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux
```

### 4. Install Dependencies
```bash
pip install -r requirements.txt
```

### 5. Run Migrations
```bash
python manage.py makemigrations feedback
python manage.py migrate
```

### 6. Create Superuser (Admin)
```bash
python manage.py createsuperuser
```

### 7. (Optional) Load Sample Data
```bash
python manage.py shell
```
```python
from feedback.models import Course
courses = [
    ('CS101', 'Introduction to Programming', 1, 'Dr. Sharma'),
    ('CS201', 'Data Structures', 3, 'Prof. Gupta'),
    ('CS301', 'Database Management', 5, 'Dr. Verma'),
    ('CS401', 'Machine Learning', 7, 'Prof. Singh'),
    ('MA101', 'Engineering Mathematics I', 1, 'Dr. Joshi'),
    ('MA201', 'Probability & Statistics', 3, 'Prof. Mehta'),
    ('EC201', 'Digital Electronics', 3, 'Dr. Kumar'),
    ('CS302', 'Operating Systems', 5, 'Prof. Patel'),
]
for code, name, sem, faculty in courses:
    Course.objects.get_or_create(code=code, defaults={
        'name': name, 'semester': sem, 'faculty_name': faculty
    })
print('Sample courses loaded!')
```

### 8. Run the Server
```bash
python manage.py runserver
```

Visit: **http://127.0.0.1:8000/**

---

## 👤 User Roles

| Role    | How to create                           | Access                              |
|---------|-----------------------------------------|-------------------------------------|
| Student | Register via `/register/`               | Submit/edit/delete own feedback     |
| Admin   | `createsuperuser` or set `is_staff=True`| Manage courses, view all feedback   |

---

## ⭐ Bonus Features

- **Search/filter courses** by name within a semester
- **Average rating** displayed per course
- **Dashboard analytics** with stats cards (total students, courses, feedbacks, avg rating)
- **AJAX-powered** interactions — no full page reloads for data operations

---

## 🛡️ Security

- Django CSRF protection enabled for all POST/PUT/DELETE requests
- Session-based authentication via Django's auth system
- Students can only edit/delete **their own** feedback
- Admin-only endpoints protected with `IsAdminUser` permission
