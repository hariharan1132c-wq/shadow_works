# Shadow Works

A team discipline and personal improvement management platform with role-based access (`ADMIN` and `USER`), task assignment & tracking, personal change verification workflows, notifications, interactive charts, and an iPhone-inspired dashboard entrance animation.

## Tech Stack

- **Backend:** Python, Django 5, Django REST Framework, Simple JWT (with Token Blacklist), `django-cors-headers`, `django-filter`, PostgreSQL (`psycopg`)
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons, Recharts, Framer Motion, Axios

## Project Structure

- `backend/` — Django REST Framework API (`/api/v1/...`)
  - `config/` — Django project settings, URLs, ASGI/WSGI
  - `apps/` — Modular Django apps (`accounts`, `members`, `tasks`, `changes`, `notifications`, `activity`, `dashboard`)
- `frontend/` — React + Vite SPA

## Quick Start

### 1. Database & Environment
Ensure PostgreSQL is running and create the database `shadow_works` (or configure `backend/.env` with your PostgreSQL credentials).

### 2. Backend Setup
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py init_admin
python manage.py runserver 8000
```
The API listens on `http://localhost:8000/api/v1/`.

On initial setup, `python manage.py init_admin` provisions the single temporary Admin account from `backend/.env` (`INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`) and enforces credential replacement on first login.

### 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Running Tests & Build Verification

```powershell
# Django test suite
cd backend
.\.venv\Scripts\python.exe manage.py test

# Frontend production build
cd frontend
npm run build
```
