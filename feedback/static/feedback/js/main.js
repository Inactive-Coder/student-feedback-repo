/*
 * Course Feedback Collector — Main JS
 * Handles all AJAX interactions for student & admin dashboards.
 */

// ── CSRF Token Setup ──
function getCookie(name) {
    let value = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                value = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return value;
}

$.ajaxSetup({
    beforeSend: function (xhr, settings) {
        if (!/^(GET|HEAD|OPTIONS|TRACE)$/i.test(settings.type) && !this.crossDomain) {
            xhr.setRequestHeader('X-CSRFToken', getCookie('csrftoken'));
        }
    }
});


// ── Utility Functions ──

function renderStars(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        html += i <= rating
            ? '<i class="bi bi-star-fill text-warning"></i>'
            : '<i class="bi bi-star text-muted"></i>';
    }
    return html;
}

function showToast(message, type) {
    type = type || 'success';
    const toast = $(`
        <div class="alert alert-${type} alert-dismissible fade show toast-alert" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `);
    $('body').append(toast);
    setTimeout(function () {
        toast.fadeOut(300, function () { $(this).remove(); });
    }, 3500);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}


// ═══════════════════════════════════════
// Page Initialization
// ═══════════════════════════════════════

// Track user's existing feedbacks: { courseId: feedbackObj }
let userFeedbacks = {};

$(document).ready(function () {

    // ── Student Dashboard Init ──
    if ($('#student-dashboard').length) {
        loadMyFeedback();

        $('#semester-select').on('change', function () { loadCourses(); });
        $('#course-search').on('input', function () { loadCourses(); });
        $('#feedback-form').on('submit', function (e) { e.preventDefault(); submitFeedback(); });
        $('#edit-feedback-form').on('submit', function (e) { e.preventDefault(); updateFeedback(); });

        // Load total courses count
        $.get('/api/courses/', function (data) {
            $('#courses-count').text(data.length);
        });
    }

    // ── Admin Dashboard Init ──
    if ($('#admin-dashboard').length) {
        loadStats();
        loadAdminCourses();
        loadAllFeedback();

        $('#admin-semester-filter').on('change', function () { loadAdminCourses(); });
        $('#course-form').on('submit', function (e) { e.preventDefault(); saveCourse(); });
    }
});


// ═══════════════════════════════════════
// STUDENT — Load Courses by Semester
// ═══════════════════════════════════════

function loadCourses() {
    var semester = $('#semester-select').val();
    var search = $('#course-search').val();

    if (!semester) {
        $('#courses-grid').html('<p class="text-muted">Select a semester to view courses.</p>');
        return;
    }

    var url = '/api/courses/?semester=' + semester;
    if (search) url += '&search=' + encodeURIComponent(search);

    $.get(url, function (data) {
        if (data.length === 0) {
            $('#courses-grid').html(
                '<div class="col-12"><p class="text-muted">No courses found for this semester.</p></div>'
            );
            return;
        }

        var html = '';
        data.forEach(function (course) {
            var stars = course.avg_rating
                ? renderStars(Math.round(course.avg_rating))
                : '<span class="text-muted small">No ratings yet</span>';

            var existing = userFeedbacks[course.id];
            var buttonHtml;

            if (existing) {
                buttonHtml = '<button class="btn btn-sm btn-outline-success w-100" ' +
                    'onclick="openEditModal(' + existing.id + ')">' +
                    '<i class="bi bi-check-circle me-1"></i>Edit Feedback</button>';
            } else {
                buttonHtml = '<button class="btn btn-sm btn-primary w-100" ' +
                    'onclick="openFeedbackModal(' + course.id + ', \'' +
                    escapeHtml(course.name).replace(/'/g, "\\'") + '\', \'' +
                    escapeHtml(course.faculty_name || '').replace(/'/g, "\\'") + '\')">' +
                    '<i class="bi bi-chat-dots me-1"></i>Give Feedback</button>';
            }

            html += '<div class="col-md-4 col-lg-3 mb-1">' +
                '<div class="card course-card h-100">' +
                '<div class="card-body">' +
                '<h6 class="card-title mb-1">' + escapeHtml(course.code) + '</h6>' +
                '<p class="card-text mb-1">' + escapeHtml(course.name) + '</p>' +
                '<small class="text-muted">Faculty: ' + escapeHtml(course.faculty_name || 'N/A') + '</small>' +
                '<div class="mt-2">' + stars +
                ' <span class="ms-1 text-muted small">(' + course.feedback_count + ')</span></div>' +
                '</div>' +
                '<div class="card-footer bg-transparent">' + buttonHtml + '</div>' +
                '</div></div>';
        });

        $('#courses-grid').html(html);
    });
}


// ═══════════════════════════════════════
// STUDENT — Submit Feedback
// ═══════════════════════════════════════

function openFeedbackModal(courseId, courseName, facultyName) {
    $('#feedback-course-id').val(courseId);
    $('#feedback-course-name').val(courseName);
    $('#feedback-faculty').val(facultyName);
    $('#feedback-rating').val('');
    $('#feedback-comment').val('');
    $('#feedback-difficulty').val('moderate');
    $('#feedback-workload').val('moderate');
    $('#feedback-recommendation').prop('checked', true);

    new bootstrap.Modal($('#feedbackModal')).show();
}

function submitFeedback() {
    var data = {
        course: parseInt($('#feedback-course-id').val()),
        faculty_name: $('#feedback-faculty').val().trim(),
        rating: parseInt($('#feedback-rating').val()),
        comment: $('#feedback-comment').val().trim(),
        difficulty: $('#feedback-difficulty').val(),
        workload: $('#feedback-workload').val(),
        recommendation: $('#feedback-recommendation').is(':checked')
    };

    // Client-side validation
    if (!data.faculty_name) { showToast('Please enter faculty name.', 'warning'); return; }
    if (!data.rating)       { showToast('Please select a rating.', 'warning'); return; }
    if (!data.comment)      { showToast('Please write your feedback.', 'warning'); return; }

    $.ajax({
        url: '/api/feedback/',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(data),
        success: function () {
            showToast('Feedback submitted successfully!', 'success');
            bootstrap.Modal.getInstance($('#feedbackModal')[0]).hide();
            loadMyFeedback();
            loadCourses();
        },
        error: function (xhr) {
            var msg = 'Error submitting feedback.';
            if (xhr.responseJSON) {
                for (var key in xhr.responseJSON) {
                    msg = xhr.responseJSON[key];
                    if (Array.isArray(msg)) msg = msg[0];
                    break;
                }
            }
            showToast(msg, 'danger');
        }
    });
}


// ═══════════════════════════════════════
// STUDENT — Feedback History
// ═══════════════════════════════════════

function loadMyFeedback() {
    $.get('/api/feedback/user/', function (data) {
        // Build lookup map
        userFeedbacks = {};
        data.forEach(function (fb) { userFeedbacks[fb.course] = fb; });

        $('#feedback-count').text(data.length);

        if (data.length === 0) {
            $('#my-feedback-table tbody').html(
                '<tr><td colspan="7" class="text-center text-muted">No feedback submitted yet.</td></tr>'
            );
            $('#avg-rating').text('—');
            return;
        }

        // Compute average
        var total = 0;
        data.forEach(function (fb) { total += fb.rating; });
        $('#avg-rating').text((total / data.length).toFixed(1));

        var html = '';
        data.forEach(function (fb) {
            var date = new Date(fb.submitted_at).toLocaleDateString('en-IN');
            html += '<tr>' +
                '<td><span class="fw-semibold">' + escapeHtml(fb.course_code) + '</span></td>' +
                '<td>' + escapeHtml(fb.course_name) + '</td>' +
                '<td>' + escapeHtml(fb.faculty_name) + '</td>' +
                '<td>' + renderStars(fb.rating) + '</td>' +
                '<td class="text-truncate" style="max-width:200px;" title="' + escapeHtml(fb.comment) + '">' +
                    escapeHtml(fb.comment) + '</td>' +
                '<td><small>' + date + '</small></td>' +
                '<td>' +
                    '<button class="btn btn-sm btn-outline-primary me-1" onclick="openEditModal(' + fb.id + ')" title="Edit">' +
                        '<i class="bi bi-pencil"></i></button>' +
                    '<button class="btn btn-sm btn-outline-danger" onclick="deleteFeedback(' + fb.id + ')" title="Delete">' +
                        '<i class="bi bi-trash"></i></button>' +
                '</td></tr>';
        });
        $('#my-feedback-table tbody').html(html);
    });
}


// ═══════════════════════════════════════
// STUDENT — Edit Feedback
// ═══════════════════════════════════════

function openEditModal(feedbackId) {
    $.get('/api/feedback/' + feedbackId + '/', function (fb) {
        $('#edit-feedback-id').val(fb.id);
        $('#edit-feedback-course-name').val(fb.course_name);
        $('#edit-feedback-faculty').val(fb.faculty_name);
        $('#edit-feedback-rating').val(fb.rating);
        $('#edit-feedback-comment').val(fb.comment);
        $('#edit-feedback-difficulty').val(fb.difficulty);
        $('#edit-feedback-workload').val(fb.workload);
        $('#edit-feedback-recommendation').prop('checked', fb.recommendation);

        new bootstrap.Modal($('#editFeedbackModal')).show();
    });
}

function updateFeedback() {
    var id = $('#edit-feedback-id').val();
    var data = {
        faculty_name: $('#edit-feedback-faculty').val().trim(),
        rating: parseInt($('#edit-feedback-rating').val()),
        comment: $('#edit-feedback-comment').val().trim(),
        difficulty: $('#edit-feedback-difficulty').val(),
        workload: $('#edit-feedback-workload').val(),
        recommendation: $('#edit-feedback-recommendation').is(':checked')
    };

    if (!data.faculty_name) { showToast('Faculty name required.', 'warning'); return; }
    if (!data.comment)      { showToast('Comment required.', 'warning'); return; }

    $.ajax({
        url: '/api/feedback/' + id + '/',
        type: 'PATCH',
        contentType: 'application/json',
        data: JSON.stringify(data),
        success: function () {
            showToast('Feedback updated!', 'success');
            bootstrap.Modal.getInstance($('#editFeedbackModal')[0]).hide();
            loadMyFeedback();
            loadCourses();
        },
        error: function () { showToast('Error updating feedback.', 'danger'); }
    });
}


// ═══════════════════════════════════════
// STUDENT — Delete Feedback
// ═══════════════════════════════════════

function deleteFeedback(id) {
    if (!confirm('Are you sure you want to delete this feedback?')) return;

    $.ajax({
        url: '/api/feedback/' + id + '/',
        type: 'DELETE',
        success: function () {
            showToast('Feedback deleted.', 'info');
            loadMyFeedback();
            loadCourses();
        },
        error: function () { showToast('Error deleting feedback.', 'danger'); }
    });
}


// ═══════════════════════════════════════
// ADMIN — Dashboard Stats
// ═══════════════════════════════════════

function loadStats() {
    $.get('/api/stats/', function (data) {
        $('#stat-students').text(data.total_students);
        $('#stat-courses').text(data.total_courses);
        $('#stat-feedbacks').text(data.total_feedbacks);
        $('#stat-avg-rating').text(data.avg_rating);
    });
}


// ═══════════════════════════════════════
// ADMIN — Course Management
// ═══════════════════════════════════════

function loadAdminCourses() {
    var semester = $('#admin-semester-filter').val();
    var url = '/api/courses/';
    if (semester) url += '?semester=' + semester;

    $.get(url, function (data) {
        if (data.length === 0) {
            $('#admin-courses-table tbody').html(
                '<tr><td colspan="7" class="text-center text-muted">No courses found.</td></tr>'
            );
            return;
        }

        var html = '';
        data.forEach(function (c) {
            var avg = c.avg_rating ? c.avg_rating + ' ★' : '—';
            html += '<tr>' +
                '<td><span class="fw-semibold">' + escapeHtml(c.code) + '</span></td>' +
                '<td>' + escapeHtml(c.name) + '</td>' +
                '<td>Sem ' + c.semester + '</td>' +
                '<td>' + escapeHtml(c.faculty_name || '—') + '</td>' +
                '<td>' + avg + '</td>' +
                '<td>' + c.feedback_count + '</td>' +
                '<td>' +
                    '<button class="btn btn-sm btn-outline-primary me-1" onclick="openEditCourseModal(' + c.id + ')" title="Edit">' +
                        '<i class="bi bi-pencil"></i></button>' +
                    '<button class="btn btn-sm btn-outline-danger" onclick="deleteCourse(' + c.id + ')" title="Delete">' +
                        '<i class="bi bi-trash"></i></button>' +
                '</td></tr>';
        });
        $('#admin-courses-table tbody').html(html);
    });
}

function openAddCourseModal() {
    $('#course-modal-title').text('Add Course');
    $('#course-id').val('');
    $('#course-form')[0].reset();
    new bootstrap.Modal($('#courseModal')).show();
}

function openEditCourseModal(id) {
    $.get('/api/courses/' + id + '/', function (c) {
        $('#course-modal-title').text('Edit Course');
        $('#course-id').val(c.id);
        $('#course-code').val(c.code);
        $('#course-name').val(c.name);
        $('#course-semester').val(c.semester);
        $('#course-faculty').val(c.faculty_name);
        $('#course-description').val(c.description);

        new bootstrap.Modal($('#courseModal')).show();
    });
}

function saveCourse() {
    var id = $('#course-id').val();
    var data = {
        code: $('#course-code').val().trim(),
        name: $('#course-name').val().trim(),
        semester: parseInt($('#course-semester').val()),
        faculty_name: $('#course-faculty').val().trim(),
        description: $('#course-description').val().trim()
    };

    if (!data.code || !data.name || !data.semester) {
        showToast('Please fill all required fields.', 'warning');
        return;
    }

    $.ajax({
        url: id ? '/api/courses/' + id + '/' : '/api/courses/',
        type: id ? 'PUT' : 'POST',
        contentType: 'application/json',
        data: JSON.stringify(data),
        success: function () {
            showToast(id ? 'Course updated!' : 'Course added!', 'success');
            bootstrap.Modal.getInstance($('#courseModal')[0]).hide();
            loadAdminCourses();
            loadStats();
        },
        error: function (xhr) {
            var msg = 'Error saving course.';
            if (xhr.responseJSON) {
                for (var key in xhr.responseJSON) {
                    msg = xhr.responseJSON[key];
                    if (Array.isArray(msg)) msg = msg[0];
                    break;
                }
            }
            showToast(msg, 'danger');
        }
    });
}

function deleteCourse(id) {
    if (!confirm('Delete this course? All associated feedback will also be removed.')) return;

    $.ajax({
        url: '/api/courses/' + id + '/',
        type: 'DELETE',
        success: function () {
            showToast('Course deleted.', 'info');
            loadAdminCourses();
            loadStats();
        },
        error: function () { showToast('Error deleting course.', 'danger'); }
    });
}


// ═══════════════════════════════════════
// ADMIN — Feedback Management
// ═══════════════════════════════════════

function loadAllFeedback() {
    $.get('/api/feedback/all/', function (data) {
        if (data.length === 0) {
            $('#admin-feedback-table tbody').html(
                '<tr><td colspan="6" class="text-center text-muted">No feedback submitted yet.</td></tr>'
            );
            return;
        }

        var html = '';
        data.forEach(function (fb) {
            var date = new Date(fb.submitted_at).toLocaleDateString('en-IN');
            html += '<tr>' +
                '<td>' + escapeHtml(fb.student_name) + '</td>' +
                '<td>' + escapeHtml(fb.course_code) + ' — ' + escapeHtml(fb.course_name) + '</td>' +
                '<td>' + renderStars(fb.rating) + '</td>' +
                '<td class="text-truncate" style="max-width:250px;" title="' + escapeHtml(fb.comment) + '">' +
                    escapeHtml(fb.comment) + '</td>' +
                '<td><small>' + date + '</small></td>' +
                '<td>' +
                    '<button class="btn btn-sm btn-outline-danger" onclick="deleteAnyFeedback(' + fb.id + ')" title="Delete">' +
                        '<i class="bi bi-trash"></i></button>' +
                '</td></tr>';
        });
        $('#admin-feedback-table tbody').html(html);
    });
}

function deleteAnyFeedback(id) {
    if (!confirm('Delete this feedback?')) return;

    $.ajax({
        url: '/api/feedback/' + id + '/',
        type: 'DELETE',
        success: function () {
            showToast('Feedback removed.', 'info');
            loadAllFeedback();
            loadStats();
        },
        error: function () { showToast('Error deleting feedback.', 'danger'); }
    });
}
