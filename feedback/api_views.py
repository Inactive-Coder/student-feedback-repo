from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.db.models import Avg, Count
from django.contrib.auth.models import User

from .models import Course, Feedback
from .serializers import CourseSerializer, FeedbackSerializer


# ── Custom Permissions ──

class IsAdminUser(permissions.BasePermission):
    """Only allow staff/admin users."""
    def has_permission(self, request, view):
        return request.user and request.user.is_staff


class IsOwnerOrAdmin(permissions.BasePermission):
    """Allow if the user owns the feedback or is admin."""
    def has_object_permission(self, request, view, obj):
        return obj.student == request.user or request.user.is_staff


# ══════════════════════════════════════
# COURSE ENDPOINTS
# ══════════════════════════════════════

class CourseListCreate(generics.ListCreateAPIView):
    """
    GET  /api/courses/?semester=X&search=Y  — list courses (filter by semester/name)
    POST /api/courses/                      — create course (admin only)
    """
    serializer_class = CourseSerializer

    def get_queryset(self):
        qs = Course.objects.all()
        semester = self.request.query_params.get('semester')
        search = self.request.query_params.get('search')
        if semester:
            qs = qs.filter(semester=semester)
        if search:
            qs = qs.filter(name__icontains=search)
        return qs

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return [permissions.IsAuthenticated()]


class CourseDetail(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PUT/DELETE /api/courses/<id>/
    Only admins can update or delete.
    """
    queryset = Course.objects.all()
    serializer_class = CourseSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return [permissions.IsAuthenticated()]


# ══════════════════════════════════════
# FEEDBACK ENDPOINTS
# ══════════════════════════════════════

class FeedbackCreate(generics.CreateAPIView):
    """POST /api/feedback/ — submit new feedback."""
    serializer_class = FeedbackSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)


class FeedbackUserList(generics.ListAPIView):
    """GET /api/feedback/user/ — list current user's feedbacks."""
    serializer_class = FeedbackSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Feedback.objects.filter(student=self.request.user).select_related('course')


class FeedbackDetail(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PATCH/DELETE /api/feedback/<id>/
    Only the feedback owner or admin can modify.
    """
    queryset = Feedback.objects.select_related('student', 'course')
    serializer_class = FeedbackSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]


class FeedbackAllList(generics.ListAPIView):
    """GET /api/feedback/all/ — admin: view all student feedback."""
    queryset = Feedback.objects.select_related('student', 'course').all()
    serializer_class = FeedbackSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]


# ══════════════════════════════════════
# DASHBOARD STATS
# ══════════════════════════════════════

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def dashboard_stats(request):
    """Return aggregate stats for the dashboard."""
    data = {
        'total_students': User.objects.filter(is_staff=False).count(),
        'total_courses': Course.objects.count(),
        'total_feedbacks': Feedback.objects.count(),
        'avg_rating': round(
            Feedback.objects.aggregate(avg=Avg('rating'))['avg'] or 0, 1
        ),
        'courses_per_semester': list(
            Course.objects.values('semester')
            .annotate(count=Count('id'))
            .order_by('semester')
        ),
        'recent_feedbacks': FeedbackSerializer(
            Feedback.objects.select_related('student', 'course')[:5],
            many=True,
        ).data,
    }
    return Response(data)
