import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { 
  app, 
  readDatabase, 
  writeDatabase, 
  generateAdminToken, 
  preserveAndValidateAnswers 
} from '../server/server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let server;
let baseUrl = '';

test.before(async () => {
  return new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => {
      server.close(resolve);
      setTimeout(resolve, 300).unref();
    });
  }
});

// 1. Database Answer Keys & PDF Links Integrity
test('QA Audit 1 & 2: Database integrity across all disciplines and PDF links', () => {
  const db = readDatabase();
  assert.ok(Array.isArray(db) && db.length >= 10, 'Database should contain all disciplines');

  let totalQuestions = 0;
  let emptyAnswers = 0;
  let palpationCount = 0;
  let surgeryHistologyPdfs = 0;

  for (const disc of db) {
    const checkQuiz = (quiz) => {
      if (!quiz || !Array.isArray(quiz.questions)) return;
      for (const q of quiz.questions) {
        totalQuestions++;
        if (!Array.isArray(q.correctOptionIds) || q.correctOptionIds.length === 0) {
          emptyAnswers++;
        }
      }
    };

    for (const lec of disc.lectures || []) {
      checkQuiz(lec.quiz);
      const url = lec.material?.url || '';
      if (url.includes('OD_palpation_mechnikov.pdf')) {
        palpationCount++;
      }
      // Check OPKH surgery lectures don't have histology PDFs (1794750835604)
      if (disc.id === 'opkh' && url.includes('1794750835604')) {
        surgeryHistologyPdfs++;
      }
    }

    for (const exam of disc.examSections || []) {
      checkQuiz(exam.quiz);
      const url = exam.material?.url || '';
      if (url.includes('OD_palpation_mechnikov.pdf')) {
        palpationCount++;
      }
    }

    checkQuiz(disc.finalCourseQuiz);
    checkQuiz(disc.finalCourseTest);
    checkQuiz(disc.finalExamQuiz);
    checkQuiz(disc.finalExamTest);
  }

  assert.equal(emptyAnswers, 0, 'Every question must have non-empty correctOptionIds');
  assert.equal(palpationCount, 0, 'No lectures or exams should point to palpation placeholder');
  assert.equal(surgeryHistologyPdfs, 0, 'Surgery lectures must not be linked to Histology uploads');
  assert.ok(totalQuestions >= 1600, `Expected >= 1600 total questions, found ${totalQuestions}`);
});

// 2. Answer Protection in POST /api/disciplines
test('QA Audit 1: POST /api/disciplines protects against stripped answer keys', async () => {
  const adminToken = generateAdminToken();

  // Fetch current database
  const currentDb = readDatabase();
  const chemDisc = currentDb.find(d => d.id === 'chem');
  assert.ok(chemDisc, 'Chem discipline must exist');
  const originalQ = chemDisc.lectures[0].quiz.questions[0];
  assert.ok(originalQ.correctOptionIds.length > 0, 'Original question must have correctOptionIds');

  // Create sanitized payload stripping correctOptionIds
  const strippedPayload = currentDb.map(d => ({
    ...d,
    lectures: d.lectures.map(l => ({
      ...l,
      quiz: l.quiz ? {
        ...l.quiz,
        questions: l.quiz.questions.map(q => ({
          ...q,
          correctOptionIds: [],
          explanation: ''
        }))
      } : l.quiz
    }))
  }));

  // Send stripped payload to POST /api/disciplines
  const postRes = await fetch(`${baseUrl}/api/disciplines`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify(strippedPayload)
  });

  assert.equal(postRes.status, 200);
  const postData = await postRes.json();
  assert.equal(postData.success, true);
  assert.ok(postData.preservedAnswersCount > 0, 'Server must preserve answers from incoming stripped payload');

  // Verify database still has answers
  const updatedDb = readDatabase();
  const updatedChem = updatedDb.find(d => d.id === 'chem');
  const preservedQ = updatedChem.lectures[0].quiz.questions[0];
  assert.deepEqual(preservedQ.correctOptionIds, originalQ.correctOptionIds, 'Answers must be safely preserved');
});

// 3. Quiz Evaluation Server Accuracy & Grading
test('QA Audit 1: /api/quiz/evaluate grades 100% with correct answers across disciplines', async () => {
  const db = readDatabase();

  const testCases = [
    { discId: 'chem', lecIndex: 0 },
    { discId: 'opkh', lecIndex: 0 },
    { discId: 'microbio', lecIndex: 0 },
    { discId: 'hygiene', lecIndex: 0 }
  ];

  for (const tc of testCases) {
    const disc = db.find(d => d.id === tc.discId);
    assert.ok(disc, `Discipline ${tc.discId} must exist`);
    const lec = disc.lectures[tc.lecIndex];
    assert.ok(lec && lec.quiz, `Lecture with quiz must exist for ${tc.discId}`);

    // Build 100% correct answers map
    const correctAnswers = {};
    for (const q of lec.quiz.questions) {
      assert.ok(q.correctOptionIds.length > 0, `Question ${q.id} in ${tc.discId} must have answer key`);
      correctAnswers[q.id] = q.correctOptionIds;
    }

    const evalRes = await fetch(`${baseUrl}/api/quiz/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        disciplineId: tc.discId,
        quizId: lec.quiz.id,
        answers: correctAnswers
      })
    });

    assert.equal(evalRes.status, 200);
    const evalData = await evalRes.json();
    assert.equal(evalData.success, true);
    assert.equal(evalData.passed, true);
    assert.equal(evalData.percentage, 100, `Expected 100% score for ${tc.discId}`);
    assert.equal(evalData.score, evalData.maxScore);

    // Assert questions returned have non-empty explanations when passed
    for (const gq of evalData.questions) {
      assert.equal(gq.isCorrect, true);
      assert.ok(gq.correctOptionIds.length > 0);
      assert.ok(gq.explanation && gq.explanation.length > 0, `Explanation must be non-empty for ${gq.id}`);
    }
  }
});

// 4. In-Memory Caching & Performance under Concurrent Requests
test('QA Audit 3: /api/disciplines serves from cache in < 150ms under concurrency', async () => {
  // Prime cache
  const primeRes = await fetch(`${baseUrl}/api/disciplines`);
  assert.equal(primeRes.status, 200);

  // Send 20 concurrent requests
  const start = Date.now();
  const promises = Array.from({ length: 20 }).map(() => fetch(`${baseUrl}/api/disciplines`));
  const responses = await Promise.all(promises);
  const totalElapsed = Date.now() - start;

  for (const res of responses) {
    assert.equal(res.status, 200);
  }

  const avgLatency = totalElapsed / 20;
  assert.ok(avgLatency < 150, `Average latency (${avgLatency.toFixed(2)}ms) must be < 150ms`);
});
