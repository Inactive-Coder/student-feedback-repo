from django.contrib import admin
from .models import Course, Feedback


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ['code', 'name', 'semester', 'faculty_name']
    list_filter = ['semester']
    search_fields = ['name', 'code', 'faculty_name']


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ['student', 'course', 'rating', 'difficulty', 'submitted_at']
    list_filter = ['rating', 'course__semester', 'difficulty']
    search_fields = ['student__username', 'course__name', 'comment']
    readonly_fields = ['submitted_at', 'updated_at']
