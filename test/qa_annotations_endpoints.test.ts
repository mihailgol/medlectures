import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let tempDir: string | null = null;
let prevDataDir: string | undefined;
let server: http.Server;
let baseUrl = '';
let serverMod: any;

describe('PDF Reader Annotations - API and Storage Hardening', () => {
  const testDocId = 'test_lecture_biochem_part1.pdf';
  const testUserId = 'test_student_user_annotations';

  before(async () => {
    prevDataDir = process.env.MEDLECTURES_DATA_DIR;
    if (!prevDataDir) {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-ann-test-'));
      fs.writeFileSync(path.join(tempDir, 'users.json'), '[]', 'utf8');
      fs.writeFileSync(path.join(tempDir, 'annotations.json'), '[]', 'utf8');
      fs.writeFileSync(path.join(tempDir, 'database.json'), '[]', 'utf8');
      process.env.MEDLECTURES_DATA_DIR = tempDir;
    }

    serverMod = await import('../server/server.ts');
    await new Promise<void>((resolve) => {
      server = http.createServer(serverMod.app);
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      if (typeof (server as any).closeAllConnections === 'function') {
        (server as any).closeAllConnections();
      }
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        setTimeout(resolve, 300).unref();
      });
    }
    if (tempDir) {
      if (prevDataDir === undefined) delete process.env.MEDLECTURES_DATA_DIR;
      else process.env.MEDLECTURES_DATA_DIR = prevDataDir;
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('verifies reading and writing annotations to data store', () => {
    const original = serverMod.readAnnotations();
    assert(Array.isArray(original), 'Annotations should be an array');

    const sampleAnnotation = {
      id: `ann_test_${Date.now()}`,
      userId: testUserId,
      documentId: testDocId,
      documentVersion: 1,
      pageNumber: 1,
      type: 'highlight',
      color: '#FEF08A',
      coordinates: { x: 0.1, y: 0.2, width: 0.3, height: 0.05 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    serverMod.writeAnnotations([...original, sampleAnnotation]);
    const reloaded = serverMod.readAnnotations();
    const found = reloaded.find((a: any) => a.id === sampleAnnotation.id);
    assert.ok(found, 'Saved annotation must be found');
    assert.equal(found.documentId, testDocId);
    assert.equal(found.type, 'highlight');
    assert.equal(found.coordinates.x, 0.1);

    serverMod.writeAnnotations(reloaded.filter((a: any) => a.id !== sampleAnnotation.id));
    const cleaned = serverMod.readAnnotations();
    assert.ok(!cleaned.some((a: any) => a.id === sampleAnnotation.id), 'Cleaned annotation should not exist');
  });

  it('validates normalized coordinates boundary [0..1]', () => {
    const rawCoords = { x: -0.5, y: 1.5, width: 2.0, height: -0.1 };
    const clamped = {
      x: Math.max(0, Math.min(1, rawCoords.x)),
      y: Math.max(0, Math.min(1, rawCoords.y)),
      width: Math.max(0, Math.min(1, rawCoords.width)),
      height: Math.max(0, Math.min(1, rawCoords.height))
    };

    assert.equal(clamped.x, 0);
    assert.equal(clamped.y, 1);
    assert.equal(clamped.width, 1);
    assert.equal(clamped.height, 0);
  });

  it('HTTP CRUD, validation ([null] -> 400), URL query stripping, clamping, and cross-user 0-leak isolation', async () => {
    const ts = Date.now();
    const origUsersRaw = fs.existsSync(path.join(serverMod.DATA_DIR, 'users.json'))
      ? fs.readFileSync(path.join(serverMod.DATA_DIR, 'users.json'), 'utf8')
      : '[]';
    const origAnn = serverMod.readAnnotations();

    try {
      // Register User A and User B via real HTTP /api/auth/register
      const regA = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Real-IP': '10.99.0.1' },
        body: JSON.stringify({ email: `ann_a_${ts}@student.med.ru`, password: 'Password123!', name: 'Student A' })
      });
      assert.equal(regA.status, 200);
      const { token: tokenA, user: userA } = await regA.json();

      const regB = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Real-IP': '10.99.0.2' },
        body: JSON.stringify({ email: `ann_b_${ts}@student.med.ru`, password: 'Password123!', name: 'Student B' })
      });
      assert.equal(regB.status, 200);
      const { token: tokenB, user: userB } = await regB.json();

      // 1. Unauthenticated GET / POST / DELETE must return 401
      assert.equal((await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`)).status, 401);
      assert.equal((await fetch(`${baseUrl}/api/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: 'bio_lec01.pdf', annotations: [] })
      })).status, 401);
      assert.equal((await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, { method: 'DELETE' })).status, 401);

      // 2. Missing documentId returns 400
      const missingDocGet = await fetch(`${baseUrl}/api/annotations`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.equal(missingDocGet.status, 400);

      // 3. [null] or non-object item in annotations returns 400 (not 500)
      const nullItemPost = await fetch(`${baseUrl}/api/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ documentId: 'bio_lec01.pdf', annotations: [null] })
      });
      assert.equal(nullItemPost.status, 400, '[null] in annotations must return 400 Bad Request');

      const arrayItemPost = await fetch(`${baseUrl}/api/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ documentId: 'bio_lec01.pdf', annotations: [['invalid']] })
      });
      assert.equal(arrayItemPost.status, 400);

      // 4. POST with URL query/hash strips query/path and clamps coordinates/points to [0..1]
      const docUrlWithQuery = `/materials/bio_lec01.pdf?token=secret_leak&page=3#section`;
      const saveARes = await fetch(`${baseUrl}/api/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({
          documentId: docUrlWithQuery,
          annotations: [
            {
              id: `ann_a_1_${ts}`,
              pageNumber: 2,
              type: 'highlight',
              color: '#FEF08A',
              coordinates: { x: -0.5, y: 1.5, width: 2.0, height: -0.1 },
              text: 'User A secret highlight'
            },
            {
              id: `ann_a_2_${ts}`,
              pageNumber: 0,
              type: 'drawing',
              points: [{ x: -1, y: 2 }, { x: 0.4, y: 0.6 }],
              strokeWidth: 99
            }
          ]
        })
      });
      assert.equal(saveARes.status, 200);
      const saveAData = await saveARes.json();
      assert.equal(saveAData.success, true);
      assert.equal(saveAData.savedCount, 2);
      assert.equal(saveAData.documentId, 'bio_lec01.pdf', 'URL path and query string must be stripped');

      // 5. GET as User A returns clamped coordinates and exact ownership
      const getARes = await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.equal(getARes.status, 200);
      const getAData = await getARes.json();
      assert.equal(getAData.annotations.length, 2);
      const h = getAData.annotations.find((a: any) => a.id === `ann_a_1_${ts}`);
      assert.equal(h.userId, userA.id);
      assert.equal(h.documentId, 'bio_lec01.pdf');
      assert.deepEqual(h.coordinates, { x: 0, y: 1, width: 1, height: 0 });
      const d = getAData.annotations.find((a: any) => a.id === `ann_a_2_${ts}`);
      assert.equal(d.pageNumber, 1, 'pageNumber < 1 must clamp to 1');
      assert.equal(d.strokeWidth, 20, 'strokeWidth > 20 must clamp to 20');
      assert.deepEqual(d.points, [{ x: 0, y: 1 }, { x: 0.4, y: 0.6 }]);

      // 6. Cross-user 0-leak isolation: User B sees 0 annotations for User A's document
      const getBRes = await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, {
        headers: { Authorization: `Bearer ${tokenB}` }
      });
      assert.equal(getBRes.status, 200);
      const getBData = await getBRes.json();
      assert.equal(getBData.annotations.length, 0, 'User B must see 0 annotations from User A');

      // User B saves own annotation and deletes own annotations -> User A untouched
      const saveBRes = await fetch(`${baseUrl}/api/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
        body: JSON.stringify({
          documentId: 'bio_lec01.pdf',
          annotations: [{ id: `ann_b_1_${ts}`, pageNumber: 1, type: 'note', text: 'User B note' }]
        })
      });
      assert.equal(saveBRes.status, 200);

      const delBRes = await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenB}` }
      });
      assert.equal(delBRes.status, 200);

      const getBVerify = await (await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, {
        headers: { Authorization: `Bearer ${tokenB}` }
      })).json();
      assert.equal(getBVerify.annotations.length, 0);

      const getAVerify = await (await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      })).json();
      assert.equal(getAVerify.annotations.length, 2, 'User B DELETE must not affect User A annotations');

      // User A DELETE removes User A annotations
      const delARes = await fetch(`${baseUrl}/api/annotations?documentId=${encodeURIComponent(docUrlWithQuery)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.equal(delARes.status, 200);

      const getAAfterDel = await (await fetch(`${baseUrl}/api/annotations?documentId=bio_lec01.pdf`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      })).json();
      assert.equal(getAAfterDel.annotations.length, 0, 'User A annotations must be cleared after DELETE');
      assert.notEqual(userA.id, userB.id);
    } finally {
      serverMod.writeAnnotations(origAnn);
      fs.writeFileSync(path.join(serverMod.DATA_DIR, 'users.json'), origUsersRaw, 'utf8');
    }
  });
});
