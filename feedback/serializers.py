from rest_framework import serializers
from .models import Course, Feedback


class CourseSerializer(serializers.ModelSerializer):
    avg_rating = serializers.SerializerMethodField()
    feedback_count = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = [
            'id', 'name', 'code', 'semester', 'description',
            'faculty_name', 'avg_rating', 'feedback_count',
        ]

    def get_avg_rating(self, obj):
        return obj.avg_rating()

    def get_feedback_count(self, obj):
        return obj.feedback_count()


class FeedbackSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.username', read_only=True)
    course_name = serializers.CharField(source='course.name', read_only=True)
    course_code = serializers.CharField(source='course.code', read_only=True)

    class Meta:
        model = Feedback
        fields = [
            'id', 'student', 'student_name', 'course', 'course_name', 'course_code',
            'faculty_name', 'rating', 'comment', 'difficulty', 'workload',
            'recommendation', 'submitted_at', 'updated_at',
        ]
        read_only_fields = ['student', 'submitted_at', 'updated_at']

    def validate(self, attrs):
        """Prevent duplicate feedback for the same course (only on create)."""
        request = self.context.get('request')
        if request and not self.instance:
            course = attrs.get('course')
            if Feedback.objects.filter(student=request.user, course=course).exists():
                raise serializers.ValidationError({
                    'course': 'You have already submitted feedback for this course. Edit your existing feedback instead.'
                })
        return attrs
