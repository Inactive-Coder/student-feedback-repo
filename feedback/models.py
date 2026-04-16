from django.db import models
from django.contrib.auth.models import User


SEMESTER_CHOICES = [(i, f'Semester {i}') for i in range(1, 9)]

DIFFICULTY_CHOICES = [
    ('easy', 'Easy'),
    ('moderate', 'Moderate'),
    ('hard', 'Hard'),
]

WORKLOAD_CHOICES = [
    ('light', 'Light'),
    ('moderate', 'Moderate'),
    ('heavy', 'Heavy'),
]


class Course(models.Model):
    """A course offered in a specific semester."""
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=20, unique=True)
    semester = models.IntegerField(choices=SEMESTER_CHOICES)
    description = models.TextField(blank=True)
    faculty_name = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ['semester', 'code']

    def __str__(self):
        return f"{self.code} - {self.name}"

    def avg_rating(self):
        avg = self.feedbacks.aggregate(models.Avg('rating'))['rating__avg']
        return round(avg, 1) if avg else None

    def feedback_count(self):
        return self.feedbacks.count()


class Feedback(models.Model):
    """Student feedback for a particular course."""
    RATING_CHOICES = [(i, str(i)) for i in range(1, 6)]

    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='feedbacks')
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='feedbacks')
    faculty_name = models.CharField(max_length=100)
    rating = models.IntegerField(choices=RATING_CHOICES)
    comment = models.TextField()
    difficulty = models.CharField(
        max_length=20, choices=DIFFICULTY_CHOICES, blank=True, default='moderate'
    )
    workload = models.CharField(
        max_length=20, choices=WORKLOAD_CHOICES, blank=True, default='moderate'
    )
    recommendation = models.BooleanField(default=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-submitted_at']
        unique_together = ['student', 'course']

    def __str__(self):
        return f"{self.student.username} -> {self.course.code} ({self.rating}\u2605)"
