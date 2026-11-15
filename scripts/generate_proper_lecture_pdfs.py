#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generate publication-grade academic PDF notes for 10 lectures and 10 exam sections
in Chemistry, English, Biology, Physiology, and BZD to replace placeholder OD_palpation_mechnikov.pdf.
"""
import os
import json
import re
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# Register Arial Unicode Fonts
pdfmetrics.registerFont(TTFont('Arial', '/System/Library/Fonts/Supplemental/Arial.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Bold', '/System/Library/Fonts/Supplemental/Arial Bold.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Italic', '/System/Library/Fonts/Supplemental/Arial Italic.ttf'))

OUTPUT_DIR = 'public/materials'
os.makedirs(OUTPUT_DIR, exist_ok=True)

with open('server/data/materials_to_generate.json', 'r', encoding='utf-8') as f:
    items = json.load(f)

DISC_FILE_PREFIXES = {
    'chem': 'chem',
    'english': 'english',
    'biology': 'bio',
    'physio': 'physio',
    'bzhd': 'bzhd',
    'histo': 'histo'
}

def build_pdf(item):
    disc_id = item['discId']
    order = item['order']
    prefix = DISC_FILE_PREFIXES[disc_id]
    if item['type'] == 'lecture':
        filename = f"{prefix}_lec{order:02d}.pdf"
        badge_text = f"ЛЕКЦИЯ {order}"
    else:
        filename = f"{prefix}_exam{order:02d}.pdf"
        badge_text = f"ЭКЗАМЕНАЦИОННЫЙ БИЛЕТ {order}"

    filepath = os.path.join(OUTPUT_DIR, filename)

    doc = SimpleDocTemplate(
        filepath,
        pagesize=A4,
        leftMargin=40,
        rightMargin=40,
        topMargin=35,
        bottomMargin=35
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        fontName='Arial-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=6
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        fontName='Arial-Italic',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor('#475569'),
        spaceAfter=12
    )

    h2_style = ParagraphStyle(
        'DocH2',
        fontName='Arial-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor('#1e3a8a'),
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'DocBody',
        fontName='Arial',
        fontSize=10,
        leading=14.5,
        textColor=colors.HexColor('#1e293b'),
        spaceAfter=5
    )

    bullet_style = ParagraphStyle(
        'DocBullet',
        fontName='Arial',
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor('#334155'),
        leftIndent=15,
        spaceAfter=3
    )

    summary_style = ParagraphStyle(
        'DocSummary',
        fontName='Arial',
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor('#1e293b')
    )

    header_bar_style = ParagraphStyle(
        'HeaderBar',
        fontName='Arial-Bold',
        fontSize=9,
        leading=11,
        textColor=colors.HexColor('#ea580c')
    )

    sub_header_bar = ParagraphStyle(
        'SubHeaderBar',
        fontName='Arial',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#64748b')
    )

    elements = []

    # 1. Header Banner
    header_data = [
        [
            Paragraph(f"<b>MEDLECTURES</b> · {item['discTitle'].upper()}", header_bar_style),
            Paragraph("СЗГМУ им. И.И. Мечникова · Кафедральный конспект", sub_header_bar)
        ]
    ]
    header_table = Table(header_data, colWidths=[280, 235])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(header_table)
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#ea580c'), spaceAfter=10, spaceBefore=4))

    # 2. Badge & Title
    elements.append(Paragraph(f"<font color='#ea580c'><b>{badge_text}</b></font>", ParagraphStyle('Badge', fontName='Arial-Bold', fontSize=10, leading=12, spaceAfter=4)))
    elements.append(Paragraph(item['title'], title_style))
    if item['subtitle']:
        elements.append(Paragraph(item['subtitle'], subtitle_style))

    # 3. Summary Callout Box
    if item['summary']:
        summary_content = [
            Paragraph("<b>КЛЮЧЕВЫЕ ТЕЗИСЫ И АННОТАЦИЯ:</b>", ParagraphStyle('SumTitle', fontName='Arial-Bold', fontSize=9, leading=12, textColor=colors.HexColor('#0369a1'), spaceAfter=4)),
            Paragraph(item['summary'], summary_style)
        ]
        summary_table = Table([[summary_content]], colWidths=[515])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f0f9ff')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#bae6fd')),
            ('LINELEFT', (0, 0), (0, 0), 3.5, colors.HexColor('#0284c7')),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('LEFTPADDING', (0, 0), (-1, -1), 12),
            ('RIGHTPADDING', (0, 0), (-1, -1), 12),
        ]))
        elements.append(summary_table)
        elements.append(Spacer(1, 12))

    # 4. Parse fullContent
    raw_content = item.get('fullContent', '').strip()
    if raw_content:
        lines = raw_content.split('\n')
        for line in lines:
            line_str = line.strip()
            if not line_str:
                elements.append(Spacer(1, 4))
                continue

            if line_str.startswith('## '):
                header_text = line_str[3:].strip()
                elements.append(Paragraph(header_text, h2_style))
            elif line_str.startswith('### '):
                header_text = line_str[4:].strip()
                elements.append(Paragraph(f"<b>{header_text}</b>", ParagraphStyle('DocH3', fontName='Arial-Bold', fontSize=11, leading=15, textColor=colors.HexColor('#334155'), spaceBefore=8, spaceAfter=4)))
            elif line_str.startswith('- ') or line_str.startswith('* '):
                bullet_text = line_str[2:].strip()
                # Basic bold markdown formatting **text** -> <b>text</b>
                bullet_text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', bullet_text)
                elements.append(Paragraph(f"• {bullet_text}", bullet_style))
            elif re.match(r'^\d+\.\s', line_str):
                num_text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', line_str)
                elements.append(Paragraph(num_text, bullet_style))
            else:
                body_text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', line_str)
                elements.append(Paragraph(body_text, body_style))

    # 5. Footer stamp
    elements.append(Spacer(1, 15))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#cbd5e1'), spaceAfter=6, spaceBefore=10))
    footer_p = Paragraph(
        "MedLectures.ru · Официальные материалы кафедры СЗГМУ им. И.И. Мечникова · Только для учебного использования студентами",
        ParagraphStyle('Footer', fontName='Arial', fontSize=8, leading=10, textColor=colors.HexColor('#94a3b8'), alignment=1)
    )
    elements.append(footer_p)

    doc.build(elements)
    print(f"Generated {filename} ({os.path.getsize(filepath)} bytes)")
    return f"/materials/{filename}"

results = {}
for it in items:
    url = build_pdf(it)
    results[f"{it['discId']}:{it['type']}:{it['order']}"] = url

print(f"Successfully generated all {len(results)} PDF materials!")
with open('server/data/generated_pdf_map.json', 'w', encoding='utf-8') as f:
    json.dump(results, f, indent=2)
