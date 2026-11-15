#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Apply all answer key fixes, correct surgery PDFs, and newly generated academic lecture PDFs
to server/data/database.json.
"""
import json
import os

DB_PATH = 'server/data/database.json'
BACKUP_PATH = 'server/data/database.before_all_fixes.backup.json'

with open(DB_PATH, 'r', encoding='utf-8') as f:
    db = json.load(f)

# Save pre-fix backup
with open(BACKUP_PATH, 'w', encoding='utf-8') as f:
    json.dump(db, f, ensure_ascii=False, indent=2)
print(f"Saved pre-fix backup to {BACKUP_PATH}")

with open('server/data/database.backup_13.json', 'r', encoding='utf-8') as f:
    bk13 = json.load(f)

with open('server/data/database.backup_14.json', 'r', encoding='utf-8') as f:
    bk14 = json.load(f)

with open('server/data/hygiene_answers.json', 'r', encoding='utf-8') as f:
    hygiene_answers = json.load(f)

with open('server/data/generated_pdf_map.json', 'r', encoding='utf-8') as f:
    pdf_map = json.load(f)

# Index backup questions
backup_questions = {}

def index_questions(source_db):
    for disc in source_db:
        for lec in disc.get('lectures', []):
            quiz = lec.get('quiz', {})
            for q in quiz.get('questions', []):
                if q.get('correctOptionIds'):
                    backup_questions[q['id']] = q
                    backup_questions[q['text'].strip()] = q
        for exam in disc.get('examSections', []):
            quiz = exam.get('quiz', {})
            for q in quiz.get('questions', []):
                if q.get('correctOptionIds'):
                    backup_questions[q['id']] = q
                    backup_questions[q['text'].strip()] = q

index_questions(bk13)
index_questions(bk14)

surgery_pdfs = {
    1: '/uploads/1794613759868-164349147-lek01.pdf',
    2: '/uploads/1794613863982-763306381-lek02.pdf',
    3: '/uploads/1794613886264-614165360-lek03.pdf',
    4: '/uploads/1794613901447-600462291-lek04.pdf',
    5: '/uploads/1794613973693-556615656-lek05.pdf',
    6: '/uploads/1794614002797-980527154-lek06_07.pdf',
    7: '/uploads/1794614002797-980527154-lek06_07.pdf',
    8: '/uploads/1794614040005-658606990-lek08.pdf',
    9: '/uploads/1794614049495-768375467-lek09.pdf',
    10: '/uploads/1794614078444-994585702-lek10.pdf',
    11: '/uploads/1794614111107-509078827-lek11.pdf',
    12: '/uploads/1794614128013-123082326-lek12.pdf',
    13: '/uploads/1794614174276-377228616-lek13.pdf',
    14: '/uploads/1794614200706-298761153-lek14.pdf'
}

fixed_questions_count = 0
fixed_materials_count = 0

for disc in db:
    did = disc['id']

    # Update lectures
    for lec in disc.get('lectures', []):
        order = lec.get('order')
        
        # 1. Check material
        key = f'{did}:lecture:{order}'
        if key in pdf_map:
            pdf_path = pdf_map[key]
            lec['material']['url'] = pdf_path
            lec['material']['name'] = os.path.basename(pdf_path)
            local_p = os.path.join('public', pdf_path.lstrip('/'))
            if os.path.exists(local_p):
                lec['material']['size'] = f'{round(os.path.getsize(local_p) / 1024)} КБ'
            fixed_materials_count += 1
        elif did == 'opkh' and order in surgery_pdfs:
            s_url = surgery_pdfs[order]
            lec['material']['url'] = s_url
            lec['material']['name'] = os.path.basename(s_url).split('-', 2)[-1]
            fixed_materials_count += 1

        # 2. Check quiz
        quiz = lec.get('quiz', {})
        for q in quiz.get('questions', []):
            if not q.get('correctOptionIds'):
                qid = q['id']
                qtext = q['text'].strip()
                if qid in hygiene_answers:
                    q['correctOptionIds'] = hygiene_answers[qid]['correctOptionIds']
                    q['explanation'] = hygiene_answers[qid]['explanation']
                    fixed_questions_count += 1
                elif qid in backup_questions:
                    q['correctOptionIds'] = backup_questions[qid]['correctOptionIds']
                    q['explanation'] = backup_questions[qid].get('explanation', '')
                    fixed_questions_count += 1
                elif qtext in backup_questions:
                    q['correctOptionIds'] = backup_questions[qtext]['correctOptionIds']
                    q['explanation'] = backup_questions[qtext].get('explanation', '')
                    fixed_questions_count += 1

    # Update exam sections
    for exam in disc.get('examSections', []):
        order = exam.get('order')
        key = f'{did}:examSection:{order}'
        if key in pdf_map:
            pdf_path = pdf_map[key]
            exam['material']['url'] = pdf_path
            exam['material']['name'] = os.path.basename(pdf_path)
            local_p = os.path.join('public', pdf_path.lstrip('/'))
            if os.path.exists(local_p):
                exam['material']['size'] = f'{round(os.path.getsize(local_p) / 1024)} КБ'
            fixed_materials_count += 1

        quiz = exam.get('quiz', {})
        for q in quiz.get('questions', []):
            if not q.get('correctOptionIds'):
                qid = q['id']
                qtext = q['text'].strip()
                if qid in hygiene_answers:
                    q['correctOptionIds'] = hygiene_answers[qid]['correctOptionIds']
                    q['explanation'] = hygiene_answers[qid]['explanation']
                    fixed_questions_count += 1
                elif qid in backup_questions:
                    q['correctOptionIds'] = backup_questions[qid]['correctOptionIds']
                    q['explanation'] = backup_questions[qid].get('explanation', '')
                    fixed_questions_count += 1
                elif qtext in backup_questions:
                    q['correctOptionIds'] = backup_questions[qtext]['correctOptionIds']
                    q['explanation'] = backup_questions[qtext].get('explanation', '')
                    fixed_questions_count += 1

# Assertions
assert fixed_questions_count == 679, f"Expected 679 fixed questions, got {fixed_questions_count}"

# Check for any remaining empty questions
total_q = 0
empty_q = 0
for disc in db:
    for lec in disc.get('lectures', []):
        for q in lec.get('quiz', {}).get('questions', []):
            total_q += 1
            if not q.get('correctOptionIds'):
                empty_q += 1
    for exam in disc.get('examSections', []):
        for q in exam.get('quiz', {}).get('questions', []):
            total_q += 1
            if not q.get('correctOptionIds'):
                empty_q += 1

assert empty_q == 0, f"Found {empty_q} questions still without answers!"
print(f"Verification: All {total_q} questions in database have valid non-empty correctOptionIds!")

with open(DB_PATH, 'w', encoding='utf-8') as f:
    json.dump(db, f, ensure_ascii=False, indent=2)

print(f"Successfully wrote updated database to {DB_PATH}")
