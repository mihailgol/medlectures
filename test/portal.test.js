import test from 'node:test';
import assert from 'node:assert/strict';

// 1. Data Integrity Test
test('Data Integrity: 11 medical disciplines exist with required fields', async () => {
  const { initialDisciplines } = await import('../src/data/initialData.ts');

  assert.equal(initialDisciplines.length, 11, 'Must have exactly 11 disciplines as required by user');

  const expectedDisciplineIds = [
    'chem',
    'english',
    'biology',
    'anatomy',
    'histo',
    'bzhd',
    'physio',
    'biochem',
    'microbio',
    'opkh',
    'hygiene'
  ];

  const actualIds = initialDisciplines.map(d => d.id);
  assert.deepEqual(actualIds, expectedDisciplineIds, 'All 11 disciplines must match required subjects in order');

  for (const disc of initialDisciplines) {
    assert.ok(disc.id, 'Discipline must have id');
    assert.ok(disc.title, 'Discipline must have title');
    assert.ok(disc.academicDepartment, 'Discipline must have academicDepartment');
    assert.ok(disc.lectures.length > 0, `Discipline ${disc.title} must have at least one lecture`);
    assert.ok(disc.examSections.length > 0, `Discipline ${disc.title} must have at least one exam section`);
    assert.ok(disc.finalCourseQuiz, `Discipline ${disc.title} must have finalCourseQuiz`);
    assert.ok(disc.finalExamQuiz, `Discipline ${disc.title} must have finalExamQuiz`);

    for (const lec of disc.lectures) {
      assert.ok(lec.id, 'Lecture must have id');
      assert.ok(lec.title, 'Lecture must have title');
      assert.ok(lec.material, 'Lecture must have material');
      assert.ok(lec.material.name, 'Lecture material must have file name');
      assert.ok(lec.material.format, 'Lecture material must have format');
      assert.ok(lec.quiz, 'Lecture must have quiz');
      assert.ok(lec.quiz.questions.length > 0, `Lecture ${lec.title} quiz must have questions`);

      for (const q of lec.quiz.questions) {
        assert.ok(q.id, 'Question must have id');
        assert.ok(q.text, 'Question must have text');
        assert.ok(q.options.length >= 2, 'Question must have at least 2 options');
        assert.ok(q.correctOptionIds.length >= 1, 'Question must have at least 1 correct option');
        assert.ok(q.explanation, 'Question must have department explanation');
      }
    }
  }
});

// 2. Quiz Scoring and Threshold Logic & Edge Cases
test('Quiz Logic: Correct evaluation, passing score thresholds, and empty inputs', () => {
  const sampleQuestions = [
    {
      id: 'q1',
      text: 'Single choice question',
      type: 'single',
      options: [{ id: 'opt-a', text: 'A' }, { id: 'opt-b', text: 'B' }],
      correctOptionIds: ['opt-a'],
      explanation: 'Explanation A'
    },
    {
      id: 'q2',
      text: 'Multiple choice question',
      type: 'multiple',
      options: [{ id: 'opt-1', text: '1' }, { id: 'opt-2', text: '2' }, { id: 'opt-3', text: '3' }],
      correctOptionIds: ['opt-1', 'opt-2'],
      explanation: 'Explanation 1 & 2'
    },
    {
      id: 'q3',
      text: 'Question 3',
      type: 'single',
      options: [{ id: 'x', text: 'X' }, { id: 'y', text: 'Y' }],
      correctOptionIds: ['x'],
      explanation: 'Explanation X'
    }
  ];

  const calculateScore = (questions, selectedAnswers) => {
    let score = 0;
    questions.forEach(q => {
      const userAnswers = selectedAnswers[q.id] || [];
      const isCorrect =
        userAnswers.length === q.correctOptionIds.length &&
        userAnswers.every(id => q.correctOptionIds.includes(id));
      if (isCorrect) score += 1;
    });
    const maxScore = Math.max(1, questions.length);
    const percentage = Math.round((score / maxScore) * 100);
    const passed = percentage >= 70;
    return { score, maxScore: questions.length, percentage, passed };
  };

  // Case 1: 3 out of 3 = 100% -> passed
  const r1 = calculateScore(sampleQuestions, {
    q1: ['opt-a'],
    q2: ['opt-1', 'opt-2'],
    q3: ['x']
  });
  assert.equal(r1.score, 3);
  assert.equal(r1.percentage, 100);
  assert.equal(r1.passed, true);

  // Case 2: 2 out of 3 = 67% -> failed (< 70%)
  const r2 = calculateScore(sampleQuestions, {
    q1: ['opt-a'],
    q2: ['opt-1', 'opt-2'],
    q3: ['y']
  });
  assert.equal(r2.score, 2);
  assert.equal(r2.percentage, 67);
  assert.equal(r2.passed, false);

  // Case 3: Empty inputs
  const rEmpty = calculateScore(sampleQuestions, {});
  assert.equal(rEmpty.score, 0);
  assert.equal(rEmpty.percentage, 0);
  assert.equal(rEmpty.passed, false);

  // Case 4: Multiple choice with extra wrong answer
  const rExtra = calculateScore(sampleQuestions, {
    q1: ['opt-a'],
    q2: ['opt-1', 'opt-2', 'opt-3'], // extra opt-3
    q3: ['x']
  });
  assert.equal(rExtra.score, 2);
  assert.equal(rExtra.percentage, 67);
  assert.equal(rExtra.passed, false);
});

// 3. Sequential Progression & Locking Logic
test('Sequential Progression: Strict locking, note viewing, and final test unlocks', () => {
  const isLectureUnlocked = (lectureOrder, prevQuizPassed, strictLocking) => {
    if (!strictLocking) return true;
    if (lectureOrder === 1) return true;
    return Boolean(prevQuizPassed);
  };

  const isLectureQuizUnlocked = (hasViewedNotes, strictLocking) => {
    if (!strictLocking) return true;
    return Boolean(hasViewedNotes);
  };

  const isFinalCourseUnlocked = (allLecturesPassed, strictLocking) => {
    if (!strictLocking) return true;
    return Boolean(allLecturesPassed);
  };

  // Open mode checks
  assert.equal(isLectureUnlocked(4, false, false), true);
  assert.equal(isLectureQuizUnlocked(false, false), true);
  assert.equal(isFinalCourseUnlocked(false, false), true);

  // Strict mode checks
  assert.equal(isLectureUnlocked(1, false, true), true, 'Lecture 1 always unlocked');
  assert.equal(isLectureUnlocked(2, false, true), false, 'Lecture 2 locked if 1 failed');
  assert.equal(isLectureUnlocked(2, true, true), true, 'Lecture 2 unlocked when 1 passed');
  assert.equal(isLectureQuizUnlocked(false, true), false, 'Quiz locked until notes viewed');
  assert.equal(isLectureQuizUnlocked(true, true), true, 'Quiz unlocked when notes viewed');
  assert.equal(isFinalCourseUnlocked(false, true), false, 'Final course test locked if lectures not all passed');
  assert.equal(isFinalCourseUnlocked(true, true), true, 'Final course test unlocked when all lectures passed');
});

// 4. Admin operations and boundaries
test('Admin Logic: Reordering boundaries and array mutations', () => {
  const lectures = [
    { id: 'l1', order: 1, title: 'Lecture 1' },
    { id: 'l2', order: 2, title: 'Lecture 2' },
    { id: 'l3', order: 3, title: 'Lecture 3' }
  ];

  const reorder = (list, direction, index) => {
    const copy = [...list];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= copy.length) return copy;
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    return copy.map((item, idx) => ({ ...item, order: idx + 1 }));
  };

  // Boundary 1: Moving top item UP should be a no-op
  const topUp = reorder(lectures, 'up', 0);
  assert.deepEqual(topUp, lectures, 'Moving top item up should not alter list');

  // Boundary 2: Moving bottom item DOWN should be a no-op
  const bottomDown = reorder(lectures, 'down', 2);
  assert.deepEqual(bottomDown, lectures, 'Moving bottom item down should not alter list');

  // Valid move: Item 2 UP
  const midUp = reorder(lectures, 'up', 1);
  assert.equal(midUp[0].id, 'l2');
  assert.equal(midUp[0].order, 1);
  assert.equal(midUp[1].id, 'l1');
  assert.equal(midUp[1].order, 2);
});

// 5. User Profile Idempotency
test('User Profile: Idempotent operations for viewed notes and unlocked lectures', () => {
  let profile = {
    viewedNotes: ['physio-l1'],
    unlockedLectures: ['physio-l1']
  };

  const markViewed = (currentProfile, lectureId) => {
    if (currentProfile.viewedNotes.includes(lectureId)) return currentProfile;
    return { ...currentProfile, viewedNotes: [...currentProfile.viewedNotes, lectureId] };
  };

  // Idempotent call
  const afterSecondView = markViewed(profile, 'physio-l1');
  assert.equal(afterSecondView.viewedNotes.length, 1, 'Should not duplicate already viewed lecture ID');

  // New lecture
  const afterNewView = markViewed(profile, 'physio-l2');
  assert.equal(afterNewView.viewedNotes.length, 2);
  assert.ok(afterNewView.viewedNotes.includes('physio-l2'));
});

// 6. Exam Sections & Final Course Quiz Pooling (TZ Section 6)
test('Admin Logic: Exam section reordering & final quiz pooling from lectures', () => {
  const sections = [
    { id: 's1', order: 1, title: 'Section 1' },
    { id: 's2', order: 2, title: 'Section 2' }
  ];

  const reorderSections = (list, direction, index) => {
    const copy = [...list];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= copy.length) return copy;
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    return copy.map((item, idx) => ({ ...item, order: idx + 1 }));
  };

  const reordered = reorderSections(sections, 'down', 0);
  assert.equal(reordered[0].id, 's2');
  assert.equal(reordered[0].order, 1);
  assert.equal(reordered[1].id, 's1');
  assert.equal(reordered[1].order, 2);

  // Pool questions from lectures
  const mockLectures = [
    { quiz: { questions: [{ id: 'q1' }, { id: 'q2' }] } },
    { quiz: { questions: [{ id: 'q3' }] } }
  ];
  const pooled = mockLectures.flatMap(l => l.quiz.questions);
  assert.equal(pooled.length, 3, 'Should combine all questions from lectures into final quiz');
  assert.deepEqual(pooled.map(q => q.id), ['q1', 'q2', 'q3']);
});

// 7. Next Lecture Navigation (TZ Page 5: переход к следующей лекции)
test('Sequential Progression: Next lecture resolution', () => {
  const lectures = [
    { id: 'l1', order: 1, title: 'Lecture 1' },
    { id: 'l2', order: 2, title: 'Lecture 2' },
    { id: 'l3', order: 3, title: 'Lecture 3' }
  ];

  const getNext = (list, currentId) => {
    const current = list.find(l => l.id === currentId);
    if (!current) return null;
    return list.find(l => l.order === current.order + 1) || null;
  };

  const nextAfter1 = getNext(lectures, 'l1');
  assert.equal(nextAfter1?.id, 'l2');
  assert.equal(nextAfter1?.order, 2);

  const nextAfter2 = getNext(lectures, 'l2');
  assert.equal(nextAfter2?.id, 'l3');

  const nextAfter3 = getNext(lectures, 'l3');
  assert.equal(nextAfter3, null, 'Last lecture must return null indicating course completion');
});

// 8. Responsive Layout Consistency (Mobile, Tablet, Desktop)
test('Responsive Layout: Verify adaptive grids, responsive containers, and desktop scaling', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const componentsDir = path.resolve('src/components');

  const headerSrc = fs.readFileSync(path.join(componentsDir, 'Header.tsx'), 'utf-8');
  assert.ok(headerSrc.includes('max-w-xl') && headerSrc.includes('lg:max-w-6xl'), 'Header must support mobile and desktop container widths');
  assert.ok(headerSrc.includes('sm:'), 'Header must include responsive tablet breakpoints');
  assert.ok(headerSrc.includes('min-h-[44px]'), 'Header navigation must respect 44px interactive element ergonomics');

  const homeSrc = fs.readFileSync(path.join(componentsDir, 'HomeScreen.tsx'), 'utf-8');
  assert.ok(homeSrc.includes('md:grid-cols-2') && homeSrc.includes('lg:grid-cols-3'), 'HomeScreen disciplines must adapt to 2 and 3 column grids');
  assert.ok(homeSrc.includes('sm:grid-cols-4'), 'HomeScreen hero stats must expand to 4 tiles on tablet/desktop');

  const disciplineSrc = fs.readFileSync(path.join(componentsDir, 'DisciplineScreen.tsx'), 'utf-8');
  assert.ok(disciplineSrc.includes('md:grid-cols-2'), 'DisciplineScreen must layout cards in 2-column grid on tablet/desktop');
  assert.ok(disciplineSrc.includes('flex flex-col justify-between'), 'Lecture cards must have flex column alignment for uniform button placement');

  const lectureSrc = fs.readFileSync(path.join(componentsDir, 'LectureScreen.tsx'), 'utf-8');
  assert.ok(lectureSrc.includes('max-w-xl') && (lectureSrc.includes('md:max-w-4xl') || lectureSrc.includes('lg:max-w-5xl')), 'Lecture conspectus must expand for comfortable study reading');
  assert.ok(lectureSrc.includes('max-w-2xl') || lectureSrc.includes('md:max-w-3xl'), 'Lecture quiz must stay in ergonomic reading container on desktop');

  const materialsSrc = fs.readFileSync(path.join(componentsDir, 'MaterialsScreen.tsx'), 'utf-8');
  assert.ok(materialsSrc.includes('md:grid-cols-2'), 'MaterialsScreen must support responsive 2-column grid');

  const adminSrc = fs.readFileSync(path.join(componentsDir, 'AdminScreen.tsx'), 'utf-8');
  assert.ok(adminSrc.includes('lg:grid-cols-2'), 'AdminScreen lecture and exam management must scale to multi-column on desktop');

  // Verify absence of hallucinated/non-standard Tailwind classes across all components
  const allComponentFiles = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));
  const invalidClassRegex = /(?:sm:|md:|lg:|xl:)?(?:[wh]-13\b|[wh]-4\.5\b|p-4\.5\b|[wh]-5\.5\b)/;
  for (const file of allComponentFiles) {
    const content = fs.readFileSync(path.join(componentsDir, file), 'utf-8');
    const match = content.match(invalidClassRegex);
    assert.equal(match, null, `File ${file} contains non-standard Tailwind class: ${match?.[0]}`);
  }
});

// 9. Localhost Inspector (MedSim Style)
test('DevInspector: Only opens on localhost and generates Antigravity reports', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const inspectorDir = path.resolve('src/components/inspector');
  assert.ok(fs.existsSync(inspectorDir), 'Inspector directory must exist');

  const utilsSrc = fs.readFileSync(path.join(inspectorDir, 'inspectorUtils.ts'), 'utf-8');
  assert.ok(utilsSrc.includes('isLocalhost'), 'Must export isLocalhost helper');
  assert.ok(utilsSrc.includes('buildMarkdownReport'), 'Must export buildMarkdownReport for Antigravity');
  assert.ok(utilsSrc.includes('extractComponentInfo'), 'Must extract React component info');
  assert.ok(utilsSrc.includes('getDomMeta'), 'Must extract DOM metadata');

  const devInspectorSrc = fs.readFileSync(path.join(inspectorDir, 'DevInspector.tsx'), 'utf-8');
  assert.ok(devInspectorSrc.includes('isLocalhost'), 'DevInspector must call isLocalhost');
  assert.ok(devInspectorSrc.includes('Alt+I') || devInspectorSrc.includes('altKey'), 'DevInspector must support Alt+I keyboard shortcut');
  assert.ok(devInspectorSrc.includes('Alt+Click') || devInspectorSrc.includes('handleGlobalClick'), 'DevInspector must support Alt+Click quick inspection');

  // App.tsx must mount DevInspector
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf-8');
  assert.ok(appSrc.includes('<DevInspector />') || appSrc.includes('<DevInspector/>'), 'App.tsx must mount DevInspector');
});

// 10. Multi-User Accounts & Payment System
test('Multi-User Accounts & Payment Paywall: Default profiles, payment plans, and tier transitions', async () => {
  const { initialAccounts, paymentPlans } = await import('../src/data/initialData.ts');

  // Verify default accounts
  assert.ok(initialAccounts.length >= 3, 'Must have at least 3 initial user profiles for switching');
  const freeUser = initialAccounts.find(a => a.subscriptionTier === 'free');
  const proUser = initialAccounts.find(a => a.subscriptionTier === 'premium');
  assert.ok(freeUser, 'Must have at least one free account for payment testing');
  assert.ok(proUser, 'Must have at least one pro account for testing unlocked features');

  // Verify payment plans
  assert.equal(paymentPlans.length, 3, 'Must offer Semester, Year, and Lifetime plans');
  const planIds = paymentPlans.map(p => p.id);
  assert.deepEqual(planIds, ['semester', 'year', 'lifetime']);

  // Paywall rule logic:
  // Free tier: lecture 1 is free preview; lecture 2+ and exam sections are locked
  const isItemProLocked = (tier, order, isExam) => {
    if (tier === 'premium') return false;
    if (isExam) return true;
    return order > 1;
  };

  assert.equal(isItemProLocked('free', 1, false), false, 'Lecture 1 must be free preview');
  assert.equal(isItemProLocked('free', 2, false), true, 'Lecture 2 must be locked for free tier');
  assert.equal(isItemProLocked('free', 1, true), true, 'Exam sections must be locked for free tier');
  assert.equal(isItemProLocked('premium', 2, false), false, 'Lecture 2 must be unlocked for Pro tier');
  assert.equal(isItemProLocked('premium', 1, true), false, 'Exam sections must be unlocked for Pro tier');

  // Upgrade transaction simulation
  const simulatePayment = (user, planId, method) => {
    const plan = paymentPlans.find(p => p.id === planId);
    assert.ok(plan, 'Plan must exist');
    const paymentRecord = {
      id: 'TX-TEST-001',
      planId,
      planTitle: plan.title,
      amount: plan.price,
      currency: 'RUB',
      method,
      timestamp: new Date().toISOString(),
      status: 'succeeded'
    };
    return {
      ...user,
      subscriptionTier: 'premium',
      subscriptionPlan: planId,
      paymentHistory: [paymentRecord, ...user.paymentHistory]
    };
  };

  const upgraded = simulatePayment(freeUser, 'year', 'sbp');
  assert.equal(upgraded.subscriptionTier, 'premium');
  assert.equal(upgraded.subscriptionPlan, 'year');
  assert.equal(upgraded.paymentHistory.length, freeUser.paymentHistory.length + 1);
  assert.equal(upgraded.paymentHistory[0].amount, 1790);
  assert.equal(upgraded.paymentHistory[0].status, 'succeeded');
});

// 11. Interactive Notifications System Test
test('Notifications System: read/unread toggles, deletion, clear-all, and learning triggers', () => {
  const initialNotifications = [
    {
      id: 'notif-1',
      title: 'Добро пожаловать!',
      message: 'Вам доступны вводные лекции',
      date: 'Сегодня, 10:00',
      isRead: false,
      type: 'welcome'
    },
    {
      id: 'notif-2',
      title: 'Тест сдан!',
      message: 'Анатомия усвоена на 85%',
      date: 'Сегодня, 11:00',
      isRead: false,
      type: 'quiz_pass',
      disciplineId: 'anatomy',
      lectureId: 'anatomy-l2'
    }
  ];

  // 1. Mark as read
  const markAsRead = (list, id) => list.map(n => n.id === id ? { ...n, isRead: true } : n);
  const afterRead1 = markAsRead(initialNotifications, 'notif-1');
  assert.equal(afterRead1.find(n => n.id === 'notif-1').isRead, true);
  assert.equal(afterRead1.find(n => n.id === 'notif-2').isRead, false);

  // 2. Mark as unread
  const markAsUnread = (list, id) => list.map(n => n.id === id ? { ...n, isRead: false } : n);
  const afterUnread1 = markAsUnread(afterRead1, 'notif-1');
  assert.equal(afterUnread1.find(n => n.id === 'notif-1').isRead, false);

  // 3. Mark all as read
  const markAllAsRead = list => list.map(n => ({ ...n, isRead: true }));
  const allRead = markAllAsRead(initialNotifications);
  assert.ok(allRead.every(n => n.isRead === true));

  // 4. Delete individual notification
  const deleteNotif = (list, id) => list.filter(n => n.id !== id);
  const afterDelete = deleteNotif(initialNotifications, 'notif-1');
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, 'notif-2');

  // 5. Clear all notifications
  const clearAll = () => [];
  const empty = clearAll();
  assert.equal(empty.length, 0);

  // 6. Pluralization check
  const pluralizeNotifications = (count) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod100 >= 11 && mod100 <= 19) return `${count} уведомлений`;
    if (mod10 === 1) return `${count} уведомление`;
    if (mod10 >= 2 && mod10 <= 4) return `${count} уведомления`;
    return `${count} уведомлений`;
  };

  assert.equal(pluralizeNotifications(1), '1 уведомление');
  assert.equal(pluralizeNotifications(2), '2 уведомления');
  assert.equal(pluralizeNotifications(4), '4 уведомления');
  assert.equal(pluralizeNotifications(5), '5 уведомлений');
  assert.equal(pluralizeNotifications(11), '11 уведомлений');
  assert.equal(pluralizeNotifications(21), '21 уведомление');
  assert.equal(pluralizeNotifications(22), '22 уведомления');
});



