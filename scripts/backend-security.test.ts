import test from 'node:test';
import assert from 'node:assert/strict';
import {
  courseUpdateSchema,
  lessonUpdateSchema,
  AccessError,
  resolveActor,
  requireRole,
  requireOwnership,
  safeId,
  assertSameOrigin,
  enrollmentMode,
  gradeQuiz,
  redactCms,
  sanitizeCmsQuery,
  safeRedirectPath,
  sendEmailSchema,
  slugifyTitle,
  type Actor,
} from '../src/lib/security';
import { sanitizeRichText, safeMediaUrl } from '../src/lib/server/rich-text';

// ── 1. Zod Schema Validation ──────────────────────────────────
test('courseUpdateSchema allows valid fields and rejects injected unknown fields', () => {
  const valid = courseUpdateSchema.safeParse({
    title: 'Khóa học TypeScript nâng cao',
    slug: 'typescript-nang-cao',
    price: 500000,
    difficulty: 'advanced',
  });
  assert.equal(valid.success, true);

  const injection = courseUpdateSchema.safeParse({
    title: 'Khóa học',
    instructor: { firebaseUid: 'evil-hacker' },
    role: 'admin',
  });
  assert.equal(injection.success, false);
});

test('lessonUpdateSchema strictly validates allowed lesson mutations', () => {
  const valid = lessonUpdateSchema.safeParse({
    title: 'Bài 1: Giới thiệu',
    order: 1,
    duration: 15,
    isFree: true,
  });
  assert.equal(valid.success, true);

  const invalid = lessonUpdateSchema.safeParse({
    title: 'Bài 1',
    course: 'other-course-id',
  });
  assert.equal(invalid.success, false);
});

// ── 2. Actor Resolution & Account Security ─────────────────────
test('resolveActor enforces email verification, active status, and supported roles', () => {
  assert.throws(
    () => resolveActor('uid-1', 'user@example.com', false, { role: 'student', status: 'active' }),
    (err: unknown) => err instanceof AccessError && err.message.includes('xác minh email')
  );

  assert.throws(
    () => resolveActor('uid-1', 'user@example.com', true, { role: 'student', status: 'locked' }),
    (err: unknown) => err instanceof AccessError && err.message.includes('khóa')
  );

  assert.throws(
    () => resolveActor('uid-1', 'user@example.com', true, { role: 'superadmin', status: 'active' }),
    (err: unknown) => err instanceof AccessError && err.message.includes('Hồ sơ tài khoản')
  );

  const actor = resolveActor('uid-1', 'student@example.com', true, { role: 'student', status: 'active' });
  assert.deepEqual(actor, { uid: 'uid-1', email: 'student@example.com', role: 'student' });
});

// ── 3. Role & Ownership Boundary ──────────────────────────────
test('requireRole and requireOwnership enforce authorization hierarchy', () => {
  const student: Actor = { uid: 'student-1', email: 's@test.com', role: 'student' };
  const instructorA: Actor = { uid: 'inst-A', email: 'a@test.com', role: 'instructor' };
  const instructorB: Actor = { uid: 'inst-B', email: 'b@test.com', role: 'instructor' };
  const admin: Actor = { uid: 'admin-1', email: 'admin@test.com', role: 'admin' };

  assert.throws(() => requireRole(student, ['instructor', 'admin']), AccessError);
  assert.doesNotThrow(() => requireRole(instructorA, ['instructor', 'admin']));
  assert.doesNotThrow(() => requireRole(admin, ['instructor', 'admin']));

  // Ownership: Instructor A can manage own course, but not Instructor B's course
  assert.doesNotThrow(() => requireOwnership(instructorA, 'inst-A'));
  assert.throws(() => requireOwnership(instructorA, 'inst-B'), AccessError);

  // Admin can manage any course
  assert.doesNotThrow(() => requireOwnership(admin, 'inst-B'));

  // Student cannot manage courses even if ownerUid matches
  assert.throws(() => requireOwnership(student, 'student-1'), AccessError);
});

// ── 4. Safe ID & Path Traversal Prevention ─────────────────────
test('safeId prevents directory traversal and rejects invalid identifier formats', () => {
  assert.equal(safeId('course-react-101'), 'course-react-101');
  assert.equal(safeId('lesson_42'), 'lesson_42');

  assert.throws(() => safeId('../../../etc/passwd'), AccessError);
  assert.throws(() => safeId('course/../../secret'), AccessError);
  assert.throws(() => safeId('<script>alert(1)</script>'), AccessError);
  assert.throws(() => safeId(''), AccessError);
  assert.throws(() => safeId(123), AccessError);
});

// ── 5. Origin Verification (CSRF Shield) ──────────────────────
test('assertSameOrigin verifies matching Origin and rejects foreign/missing Origin', () => {
  const reqUrl = 'https://eduflow.example.com/api/learning/enroll';
  assert.doesNotThrow(() => assertSameOrigin('https://eduflow.example.com', reqUrl));
  assert.throws(() => assertSameOrigin('https://attacker.com', reqUrl), AccessError);
  assert.throws(() => assertSameOrigin(null, reqUrl), AccessError);
  assert.throws(() => assertSameOrigin('', reqUrl), AccessError);
});

// ── 6. Enrollment Mode & Payment Guard ─────────────────────────
test('enrollmentMode protects against unauthorized paid enrollment without payment gateway', () => {
  assert.equal(enrollmentMode(0, false, false), 'free');
  assert.equal(enrollmentMode(200000, true, false), 'demo');

  // In production, paid course fails closed because online payment gateway is not configured
  assert.throws(
    () => enrollmentMode(200000, true, true),
    (err: unknown) => err instanceof AccessError && err.status === 409
  );

  // Negative or NaN price
  assert.throws(() => enrollmentMode(-1000, false, false), AccessError);
  assert.throws(() => enrollmentMode('free', false, false), AccessError);
});

// ── 7. Quiz Grading Authoritative Engine ──────────────────────
test('gradeQuiz computes authoritative scores and validates answers', () => {
  const questions = [
    {
      id: 1,
      points: 2,
      type: 'single_choice',
      options: [
        { id: 10, text: 'Opt A', isCorrect: false },
        { id: 11, text: 'Opt B', isCorrect: true },
      ],
    },
    {
      id: 2,
      points: 3,
      type: 'multiple_choice',
      options: [
        { id: 20, text: 'Opt X', isCorrect: true },
        { id: 21, text: 'Opt Y', isCorrect: true },
        { id: 22, text: 'Opt Z', isCorrect: false },
      ],
    },
  ];

  // All correct answers
  const resultPass = gradeQuiz(questions, { '1': 11, '2': [20, 21] }, 80);
  assert.equal(resultPass.score, 100);
  assert.equal(resultPass.earnedPoints, 5);
  assert.equal(resultPass.totalPoints, 5);
  assert.equal(resultPass.passed, true);

  // Partially correct (got Q1 correct, Q2 wrong)
  const resultFail = gradeQuiz(questions, { '1': 11, '2': [20, 22] }, 80);
  assert.equal(resultFail.score, 40); // 2 / 5 = 40%
  assert.equal(resultFail.passed, false);

  // Reject foreign question IDs
  assert.throws(() => gradeQuiz(questions, { '999': 10 }, 80), AccessError);

  // Reject multi-select on single-choice question
  assert.throws(() => gradeQuiz(questions, { '1': [10, 11] }, 80), AccessError);
});

// ── 8. CMS Payload Sanitization (Redaction) ───────────────────
test('redactCms removes answers, user email, and firebaseUid from client payloads', () => {
  const rawQuizPayload = {
    id: 1,
    title: 'Kiểm tra React Hook',
    questions: [
      {
        id: 101,
        text: 'useState làm gì?',
        isCorrect: true,
        explanation: 'Lời giải bí mật cho bài test',
        options: [
          { id: 1, text: 'Lưu state', isCorrect: true },
          { id: 2, text: 'Render DOM', isCorrect: false },
        ],
      },
    ],
    instructor: {
      id: 5,
      name: 'Thầy Minh',
      firebaseUid: 'SECRET_FIREBASE_UID_123',
      email: 'secret_instructor@school.edu',
    },
  };

  const redacted = redactCms(rawQuizPayload);
  const json = JSON.stringify(redacted);

  assert.equal(json.includes('isCorrect'), false, 'Must not leak isCorrect');
  assert.equal(json.includes('SECRET_FIREBASE_UID_123'), false, 'Must not leak firebaseUid');
  assert.equal(json.includes('explanation'), false, 'Must not leak explanation');
  assert.equal(json.includes('secret_instructor@school.edu'), false, 'Must not leak email');
  assert.equal(redacted.title, 'Kiểm tra React Hook');
  assert.equal(redacted.instructor.name, 'Thầy Minh');
});

// ── 9. HTML & Media URL Sanitization ──────────────────────────
test('sanitizeRichText strips dangerous tags and scripts while keeping safe formatting', () => {
  const dirty = '<p>Bài học hay</p><script>alert("xss")</script><iframe src="malicious.html"></iframe><a href="https://example.com">Tài liệu</a>';
  const clean = sanitizeRichText(dirty);

  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('alert('), false);
  assert.equal(clean.includes('<iframe>'), false);
  assert.equal(clean.includes('<p>Bài học hay</p>'), true);
  assert.equal(clean.includes('rel="noopener noreferrer"'), true);
});

test('safeMediaUrl allows valid http/https and relative paths, rejects dangerous schemes', () => {
  assert.equal(safeMediaUrl('https://cdn.example.com/video.mp4'), 'https://cdn.example.com/video.mp4');
  assert.equal(safeMediaUrl('http://cdn.example.com/video.mp4'), 'http://cdn.example.com/video.mp4');
  assert.equal(safeMediaUrl('/uploads/sample.mp4'), '/uploads/sample.mp4');

  // Dangerous URLs become empty string
  assert.equal(safeMediaUrl('javascript:alert(1)'), '');
  assert.equal(safeMediaUrl('data:text/html,<script>evil</script>'), '');
  assert.equal(safeMediaUrl('//malicious-domain.com/evil.mp4'), '');
  assert.equal(safeMediaUrl('/\\\\evil.com/video.mp4'), '');
  assert.equal(safeMediaUrl('https://example.com/\x07bad.mp4'), '');
  assert.equal(safeMediaUrl('vbscript:msgbox(1)'), '');
});

// ── 10. CMS Query Allowlist, Redirect & Header Security ───────
test('sanitizeCmsQuery enforces endpoint allowlist and rejects relational leaks', () => {
  const valid = sanitizeCmsQuery('/courses', {
    filters: { category: { slug: { $eq: 'web-development' } } },
    sort: ['totalStudents:desc'],
    pagination: { page: 1, pageSize: 12 },
  });
  assert.equal(valid.pagination?.pageSize, 12);

  assert.throws(
    () => sanitizeCmsQuery('/courses', { filters: { instructor: { email: { $containsi: '@' } } } }),
    AccessError,
  );
  assert.throws(
    () => sanitizeCmsQuery('/quizzes', { filters: { questions: { id: { $eq: 1 } } } }),
    AccessError,
  );
  assert.throws(
    () => sanitizeCmsQuery('/courses', { pagination: { pageSize: 999 } }),
    AccessError,
  );
  assert.throws(
    () => sanitizeCmsQuery('/users', {}),
    AccessError,
  );
});

test('safeRedirectPath blocks open redirects, sendEmailSchema blocks CRLF, and resolveActor enforces status', () => {
  assert.equal(safeRedirectPath('/courses?search=a'), '/courses?search=a');
  assert.equal(safeRedirectPath('/checkout/react-nextjs-masterclass'), '/checkout/react-nextjs-masterclass');
  assert.equal(safeRedirectPath('//evil.com'), null);
  assert.equal(safeRedirectPath('https://evil.com/phish'), null);
  assert.equal(safeRedirectPath('\\\\evil\\share'), null);
  assert.equal(safeRedirectPath('/ok\n'), null);

  assert.equal(
    sendEmailSchema.safeParse({
      to: 'student@example.com',
      subject: "Hello\r\nBcc: evil@attacker.com",
      html: '<p>Hi</p>',
    }).success,
    false,
  );

  for (const status of ['pending', 'suspended', 'disabled', undefined]) {
    assert.throws(
      () => resolveActor('uid-2', 'user@example.com', true, { role: 'student', status }),
      AccessError,
    );
  }

  const longSlug = slugifyTitle('khoa hoc '.repeat(40));
  assert.ok(longSlug.length <= 150 && !longSlug.endsWith('-'));

  assert.throws(
    () => gradeQuiz([{ id: 1, options: [] }], { '1': 0 }, 80),
    (err: unknown) => err instanceof AccessError && err.status === 409,
  );
});

