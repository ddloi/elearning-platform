import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AccessError,
  courseCreateSchema,
  enrollmentMode,
  escapeHtml,
  evaluateCourseCompletion,
  gradeQuiz,
  lessonCreateSchema,
  requireOwnership,
  resolveActor,
  sendEmailSchema,
  slugifyTitle,
  type Actor,
  type GradingQuestion,
} from '../src/lib/security';
import { csvCell, serializeCSV } from '../src/app/(admin)/admin/reports/report-utils';
import { resolveResumeLesson } from '../src/lib/learning-resume';

// ── 1. Quiz Grading Logic ─────────────────────────────────────
test('gradeQuiz scores single and multi-select questions and checks passing threshold', () => {
  const questions: GradingQuestion[] = [
    {
      id: 1,
      type: 'single_choice',
      points: 2,
      options: [
        { id: 10, text: 'A', isCorrect: true },
        { id: 11, text: 'B', isCorrect: false },
      ],
    },
    {
      id: 2,
      type: 'multiple_choice',
      points: 1,
      options: [
        { id: 20, text: 'X', isCorrect: true },
        { id: 21, text: 'Y', isCorrect: true },
        { id: 22, text: 'Z', isCorrect: false },
      ],
    },
  ];

  const full = gradeQuiz(questions, { 1: 10, 2: [21, 20] }, 70);
  assert.deepEqual(full, {
    score: 100,
    correct: 2,
    total: 2,
    earnedPoints: 3,
    totalPoints: 3,
    passed: true,
  });

  // Partial selection on multiple_choice earns 0 points; 2/3 -> 67% < 70%
  const partialFail = gradeQuiz(questions, { 1: 10, 2: [20] }, 70);
  assert.deepEqual(partialFail, {
    score: 67,
    correct: 1,
    total: 2,
    earnedPoints: 2,
    totalPoints: 3,
    passed: false,
  });

  // Exact passing score boundary passes
  const boundaryPass = gradeQuiz(questions, { 1: 10, 2: [20] }, 67);
  assert.equal(boundaryPass.passed, true);
});

test('gradeQuiz rejects invalid submissions, empty quizzes, and unconfigured answers', () => {
  assert.throws(
    () => gradeQuiz([], {}, 70),
    (err: unknown) => err instanceof AccessError && err.status === 409
  );

  const singleQ: GradingQuestion[] = [
    {
      id: 1,
      type: 'single_choice',
      options: [
        { id: 1, text: 'True', isCorrect: true },
        { id: 2, text: 'False', isCorrect: false },
      ],
    },
  ];

  // Unknown question id
  assert.throws(
    () => gradeQuiz(singleQ, { 999: 1 }, 70),
    (err: unknown) => err instanceof AccessError && err.status === 400
  );

  // Multiple selections on single-choice question
  assert.throws(
    () => gradeQuiz(singleQ, { 1: [1, 2] }, 70),
    (err: unknown) => err instanceof AccessError && err.status === 400
  );

  // Unknown option id
  assert.throws(
    () => gradeQuiz(singleQ, { 1: 99 }, 70),
    (err: unknown) => err instanceof AccessError && err.status === 400
  );

  // Duplicate option ids on multiple_choice
  const multiQ: GradingQuestion[] = [
    {
      id: 2,
      type: 'multiple_choice',
      options: [
        { id: 1, text: 'A', isCorrect: true },
        { id: 2, text: 'B', isCorrect: true },
      ],
    },
  ];
  assert.throws(
    () => gradeQuiz(multiQ, { 2: [1, 1] }, 70),
    (err: unknown) => err instanceof AccessError && err.status === 400
  );

  // Question with no correct option configured
  const brokenQ: GradingQuestion[] = [
    {
      id: 3,
      type: 'single_choice',
      options: [{ id: 1, text: 'Only', isCorrect: false }],
    },
  ];
  assert.throws(
    () => gradeQuiz(brokenQ, { 3: 1 }, 70),
    (err: unknown) => err instanceof AccessError && err.status === 409
  );
});

// ── 2. Course Completion & Progress Reconciliation ────────────
test('evaluateCourseCompletion requires all lessons and passing quiz attempts', () => {
  assert.equal(evaluateCourseCompletion([], ['lesson-1'], [{ quizId: 'q1', passed: true }]), false);

  const lessons = [
    { slug: 'lesson-1', quiz: null },
    { slug: 'lesson-2', quiz: { id: 12, documentId: 'quiz-doc-12' } },
  ];

  // Missing one lesson
  assert.equal(
    evaluateCourseCompletion(lessons, ['lesson-1'], [{ quizId: 'quiz-doc-12', passed: true }]),
    false
  );

  // All lessons done, quiz failed
  assert.equal(
    evaluateCourseCompletion(lessons, ['lesson-1', 'lesson-2'], [{ quizId: 'quiz-doc-12', passed: false }]),
    false
  );

  // All lessons done, quiz passed by documentId
  assert.equal(
    evaluateCourseCompletion(lessons, ['lesson-1', 'lesson-2'], [{ quizId: 'quiz-doc-12', passed: true }]),
    true
  );

  // All lessons done, quiz passed by numeric id fallback
  assert.equal(
    evaluateCourseCompletion(lessons, ['lesson-1', 'lesson-2'], [{ quizId: 12, passed: true }]),
    true
  );

  // Course without quizzes passes when all lesson slugs exist
  assert.equal(
    evaluateCourseCompletion([{ slug: 'l1' }, { slug: 'l2' }], ['l1', 'l2'], []),
    true
  );
});

// ── 3. Input Validation & Authorization Guards ────────────────
test('courseCreateSchema, lessonCreateSchema, and sendEmailSchema enforce strict input bounds', () => {
  assert.equal(
    courseCreateSchema.safeParse({
      title: 'Next.js 16 Cơ bản',
      slug: 'nextjs-16-co-ban',
      description: 'Nội dung chi tiết',
      difficulty: 'beginner',
      price: 0,
    }).success,
    true
  );

  assert.equal(
    courseCreateSchema.safeParse({
      title: 'AB',
      slug: 'INVALID SLUG',
      description: 'desc',
      difficulty: 'beginner',
    }).success,
    false
  );

  // Strict schema rejects client trying to pre-publish course on creation
  assert.equal(
    courseCreateSchema.safeParse({
      title: 'Next.js Security',
      slug: 'nextjs-security',
      description: 'desc',
      difficulty: 'advanced',
      isPublished: true,
    }).success,
    false
  );

  assert.equal(
    lessonCreateSchema.safeParse({
      title: 'Bài 1',
      slug: 'bai-1',
      content: 'Nội dung bài 1',
      order: 1,
      courseId: 'course_doc_1',
    }).success,
    true
  );

  assert.equal(
    lessonCreateSchema.safeParse({
      title: 'Bài 1',
      slug: 'bai-1',
      content: 'Nội dung',
      order: -1,
      courseId: '../escape',
    }).success,
    false
  );

  assert.equal(
    sendEmailSchema.safeParse({
      to: 'student@example.com',
      subject: 'Thông báo',
      html: '<p>Xin chào</p>',
    }).success,
    true
  );

  assert.equal(
    sendEmailSchema.safeParse({
      to: 'not-an-email',
      subject: '',
      html: '',
    }).success,
    false
  );
});

test('enrollmentMode, resolveActor, and requireOwnership enforce privilege boundaries', () => {
  assert.equal(enrollmentMode(0, false, true), 'free');
  assert.equal(enrollmentMode(299000, true, false), 'demo');
  assert.throws(() => enrollmentMode(299000, false, false), (e: unknown) => e instanceof AccessError && e.status === 409);
  assert.throws(() => enrollmentMode(299000, true, true), (e: unknown) => e instanceof AccessError && e.status === 409);

  const instructor: Actor = resolveActor('u-inst', 'inst@eduflow.vn', true, { role: 'instructor', status: 'active' });
  const admin: Actor = resolveActor('u-admin', 'admin@eduflow.vn', true, { role: 'admin', status: 'active' });

  assert.doesNotThrow(() => requireOwnership(instructor, 'u-inst'));
  assert.throws(() => requireOwnership(instructor, 'u-other'), AccessError);
  assert.doesNotThrow(() => requireOwnership(admin, 'u-other'));
});

// ── 4. Slugify, HTML Escaping & CSV Formula Injection ─────────
test('slugifyTitle, escapeHtml, and CSV export helpers sanitize untrusted inputs', () => {
  assert.equal(
    slugifyTitle('  Khóa học Lập trình Đầy Đủ & Thực Chiến!  '),
    'khoa-hoc-lap-trinh-day-du-thuc-chien'
  );

  assert.equal(
    escapeHtml(`<script>alert("x" & 'y')</script>`),
    '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;'
  );

  assert.equal(csvCell('=cmd|"/C calc"!A0'), '"\'=cmd|""/C calc""!A0"');
  assert.equal(csvCell('  +SUM(A1:A2)'), '"\'  +SUM(A1:A2)"');
  assert.equal(csvCell('-100'), '"\'-100"');
  assert.equal(csvCell('@IMPORTXML'), '"\'@IMPORTXML"');
  assert.equal(csvCell('Bình thường'), '"Bình thường"');

  assert.equal(serializeCSV([]), '');
  assert.equal(
    serializeCSV([
      { Name: '=EVIL()', Score: 95 },
      { Name: 'Lan "A"', Score: 100 },
    ]),
    '"Name","Score"\r\n"\'=EVIL()","95"\r\n"Lan ""A""","100"'
  );
});

// ── 5. Smart Resume Lesson Resolution ─────────────────────────
test('resolveResumeLesson prioritizes last-visited incomplete, then currentLessonId, then first incomplete sorted by order', () => {
  const unsorted = [
    { id: 30, slug: 'bai-3', title: 'Bài 3', order: 3 },
    { id: 10, slug: 'bai-1', title: 'Bài 1', order: 1 },
    { id: 20, slug: 'bai-2', title: 'Bài 2', order: 2 },
  ];

  // 1. Empty lessons returns null
  assert.equal(resolveResumeLesson([], null, null), null);

  // 2. Last visited incomplete lesson wins
  assert.equal(
    resolveResumeLesson(unsorted, { currentLessonId: 'bai-1', completedLessons: ['bai-1'] }, 'bai-3')?.slug,
    'bai-3',
  );

  // 3. Completed lastVisited skips to incomplete currentLessonId
  assert.equal(
    resolveResumeLesson(unsorted, { currentLessonId: '20', completedLessons: ['bai-1'] }, 'bai-1')?.slug,
    'bai-2',
  );

  // 4. Both completed skips to first incomplete in ascending order
  assert.equal(
    resolveResumeLesson(unsorted, { currentLessonId: 'bai-2', completedLessons: ['bai-1', 'bai-2'] }, 'bai-1')?.slug,
    'bai-3',
  );

  // 5. All completed falls back cleanly to lastVisited -> current -> sorted[0]
  assert.equal(
    resolveResumeLesson(unsorted, { currentLessonId: 'bai-3', completedLessons: ['bai-1', 'bai-2', 'bai-3'] }, 'bai-2')?.slug,
    'bai-2',
  );
  assert.equal(
    resolveResumeLesson(unsorted, { currentLessonId: 'bai-3', completedLessons: ['bai-1', 'bai-2', 'bai-3'] }, null)?.slug,
    'bai-3',
  );
  assert.equal(resolveResumeLesson(unsorted, null, null)?.slug, 'bai-1');
});
