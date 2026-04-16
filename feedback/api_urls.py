from django.urls import path
from . import api_views

urlpatterns = [
    # Courses
    path('courses/', api_views.CourseListCreate.as_view(), name='api-course-list'),
    path('courses/<int:pk>/', api_views.CourseDetail.as_view(), name='api-course-detail'),

    # Feedback
    path('feedback/', api_views.FeedbackCreate.as_view(), name='api-feedback-create'),
    path('feedback/user/', api_views.FeedbackUserList.as_view(), name='api-feedback-user'),
    path('feedback/all/', api_views.FeedbackAllList.as_view(), name='api-feedback-all'),
    path('feedback/<int:pk>/', api_views.FeedbackDetail.as_view(), name='api-feedback-detail'),

    # Stats
    path('stats/', api_views.dashboard_stats, name='api-stats'),
]
