from django.shortcuts import render, redirect
from django.contrib.auth import login, logout, authenticate
from django.contrib.auth.decorators import login_required
from django.contrib import messages

from .forms import StudentRegistrationForm


def login_view(request):
    """Handle student/admin login."""
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return redirect('dashboard')
        else:
            messages.error(request, 'Invalid username or password.')

    return render(request, 'feedback/login.html')


def register_view(request):
    """Handle new student registration."""
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        form = StudentRegistrationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, 'Account created successfully!')
            return redirect('dashboard')
    else:
        form = StudentRegistrationForm()

    return render(request, 'feedback/register.html', {'form': form})


def logout_view(request):
    """Log out and redirect to login page."""
    logout(request)
    return redirect('login')


@login_required
def dashboard_view(request):
    """Route to the correct dashboard based on user role."""
    if request.user.is_staff:
        return render(request, 'feedback/admin_dashboard.html')
    return render(request, 'feedback/student_dashboard.html')
