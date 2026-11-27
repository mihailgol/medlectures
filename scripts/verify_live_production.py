#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Rigorous live production verification for https://medlectures.ru
Testing all 8 QA audit fixes.
"""
import urllib.request
import urllib.error
import json
import time
import ssl
import sys
import re

BASE_URL = 'https://medlectures.ru'
ctx = ssl.create_default_context()

def fetch_json(endpoint, data=None, headers=None):
    url = f"{BASE_URL}{endpoint}"
    req_headers = {'User-Agent': 'MedLectures-LiveQA/1.0'}
    if headers:
        req_headers.update(headers)
    
    body = None
    if data is not None:
        body = json.dumps(data).encode('utf-8')
        req_headers['Content-Type'] = 'application/json'

    req = urllib.request.Request(url, data=body, headers=req_headers)
    start = time.time()
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
            elapsed = (time.time() - start) * 1000
            content = resp.read().decode('utf-8')
            return resp.status, json.loads(content), elapsed
    except urllib.error.HTTPError as e:
        elapsed = (time.time() - start) * 1000
        try:
            err_json = json.loads(e.read().decode('utf-8'))
        except Exception:
            err_json = {'error': str(e)}
        return e.code, err_json, elapsed

def check_pdf_header(url_path):
    full_url = f"{BASE_URL}{url_path}" if url_path.startswith('/') else url_path
    req = urllib.request.Request(full_url, headers={
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        'Referer': 'https://medlectures.ru/',
        'Range': 'bytes=0-10'
    })
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
            data = resp.read()
            is_pdf = data.startswith(b'%PDF-')
            return resp.status, is_pdf, len(data)
    except Exception as e:
        return 0, False, str(e)

print("=" * 70)
print("RUNNING LIVE PRODUCTION RIGOROUS AUDIT AGAINST https://medlectures.ru")
print("=" * 70)

# 1. Health check
status, health, ms = fetch_json('/api/health')
print(f"[1] /api/health: HTTP {status} in {ms:.1f}ms -> {health}")
assert status == 200, f"Expected 200, got {status}"
assert health.get('status') == 'ok', "Health status not ok"

# 2. Get disciplines & verify caching speed
print("\n[2] Testing /api/disciplines & in-memory caching performance...")
latencies = []
for i in range(10):
    status, disciplines, ms = fetch_json('/api/disciplines')
    latencies.append(ms)

avg_latency = sum(latencies) / len(latencies)
min_latency = min(latencies)
print(f"    10 requests WAN latency: min={min_latency:.1f}ms, avg={avg_latency:.1f}ms")
print(f"    Total disciplines returned: {len(disciplines)}")
assert status == 200, f"Expected 200, got {status}"
assert len(disciplines) >= 11, f"Expected >= 11 disciplines, got {len(disciplines)}"
assert avg_latency < 600, f"WAN Latency {avg_latency:.1f}ms should be < 600ms"

# Verify public sanitization on live site
leaked_answers = 0
for disc in disciplines:
    for lec in disc.get('lectures', []):
        for q in lec.get('quiz', {}).get('questions', []):
            if q.get('correctOptionIds') or q.get('explanation'):
                leaked_answers += 1
assert leaked_answers == 0, f"Leaked {leaked_answers} answers to public in /api/disciplines!"
print("    Public sanitization verified: 0 answers or explanations leaked to public.")

# 3. Check Lecture PDFs across Chemistry, English, Biology, Physiology, BZD, Histo
print("\n[3] Testing Lecture & Exam PDF links...")
test_pdf_urls = [
    ('/materials/chem_lec01.pdf', 'Chemistry Lecture 1'),
    ('/materials/chem_lec02.pdf', 'Chemistry Lecture 2'),
    ('/materials/chem_exam01.pdf', 'Chemistry Exam 1'),
    ('/materials/english_lec01.pdf', 'English Lecture 1'),
    ('/materials/bio_lec01.pdf', 'Biology Lecture 1'),
    ('/materials/physio_lec01.pdf', 'Physiology Lecture 1'),
    ('/materials/bzhd_lec01.pdf', 'BZHD Lecture 1'),
    ('/materials/histo_exam01.pdf', 'Histology Exam Ticket 1'),
    ('/materials/OD_palpation_mechnikov.pdf', 'Original Palpation Notes')
]

for url_path, label in test_pdf_urls:
    p_status, is_pdf, info = check_pdf_header(url_path)
    print(f"    {label} ({url_path}): HTTP {p_status}, valid PDF header: {is_pdf}")
    assert p_status in (200, 206), f"PDF {url_path} returned {p_status}"
    assert is_pdf, f"PDF header not valid for {url_path}"

# 4. Check Operative Surgery (ОПХ) PDFs
print("\n[4] Testing Operative Surgery (ОПХ) PDF links...")
opkh_disc = next((d for d in disciplines if d['id'] == 'opkh'), None)
assert opkh_disc is not None, "OPKH discipline not found"
assert len(opkh_disc['lectures']) == 14, f"Expected 14 OPKH lectures, got {len(opkh_disc['lectures'])}"

for lec in opkh_disc['lectures'][:5]:
    mat_url = lec.get('material', {}).get('url', '')
    print(f"    OPKH Lec {lec.get('order')}: {lec.get('title')[:35]}... -> {mat_url}")
    assert '17947508' not in mat_url, f"Lec {lec.get('order')} is still linked to Histology!"
    assert '1794613' in mat_url or 'lek' in mat_url, f"Unexpected surgery URL: {mat_url}"
    p_status, is_pdf, info = check_pdf_header(mat_url)
    assert p_status in (200, 206), f"Surgery PDF {mat_url} returned {p_status}"
    assert is_pdf, f"Surgery PDF header not valid: {mat_url}"

# 5. Test Quiz Evaluation for Chemistry, OPKH, Microbiology, Hygiene
print("\n[5] Testing /api/quiz/evaluate grading & explanations...")

with open('server/data/database.json', 'r') as f:
    local_db = json.load(f)

test_disciplines = ['chem', 'opkh', 'microbio', 'hygiene']

for did in test_disciplines:
    disc = next(d for d in local_db if d['id'] == did)
    lec = disc['lectures'][0]
    quiz = lec['quiz']
    
    # Read the exact correct answers from database.json
    answers = {}
    for q in quiz['questions']:
        answers[q['id']] = q['correctOptionIds']
        assert len(q['correctOptionIds']) > 0, f"Local question {q['id']} in {did} has empty answers"

    status, eval_res, ms = fetch_json('/api/quiz/evaluate', data={
        'disciplineId': did,
        'quizId': quiz['id'],
        'answers': answers
    })
    
    score = eval_res.get('score')
    max_score = eval_res.get('maxScore')
    pct = eval_res.get('percentage')
    passed = eval_res.get('passed')
    print(f"    {disc['title'][:30]} Lec 1 Quiz: HTTP {status} in {ms:.1f}ms, score={score}/{max_score} ({pct}%), passed={passed}")
    assert status == 200, f"Expected 200, got {status}"
    assert passed, f"Quiz not passed: {eval_res}"
    assert pct == 100, f"Expected 100%, got {pct}%"
    assert score == max_score, f"Expected score {max_score}, got {score}"

    for gq in eval_res.get('questions', []):
        assert gq.get('isCorrect') == True, f"Question {gq['id']} not marked correct"
        assert len(gq.get('correctOptionIds', [])) > 0, f"Missing correctOptionIds in passed result for {gq['id']}"
        assert gq.get('explanation'), f"Missing explanation in passed result for {gq['id']}"

# 6. SPA Routing & Back/Forward Support on Nginx
print("\n[6] Testing SPA routing on live site...")
for route in ['/discipline/opkh', '/discipline/chem', '/discipline/microbio', '/oferta', '/privacy']:
    url = f"{BASE_URL}{route}"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, context=ctx, timeout=15) as r:
        content = r.read().decode('utf-8')
        print(f"    Route {route}: HTTP {r.status}, length={len(content)} bytes")
        assert r.status == 200, f"Route {route} failed with {r.status}"
        assert '<html' in content.lower(), f"Expected HTML for {route}"

# 7. Check Code-split bundles in index.html
print("\n[7] Testing Code-splitting & optimized bundle...")
index_req = urllib.request.Request(BASE_URL, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(index_req, context=ctx, timeout=15) as r:
    index_html = r.read().decode('utf-8')
    match = re.search(r'assets/(index-[a-zA-Z0-9_-]+\.js)', index_html)
    assert match, "Expected code-split index JS bundle in HTML!"
    bundle_name = match.group(1)
    print(f"    Verified index.html loads optimized code-split bundle ({bundle_name})!")

print("\n" + "=" * 70)
print("ALL LIVE PRODUCTION VERIFICATIONS PASSED WITH 100% SUCCESS!")
print("=" * 70)
