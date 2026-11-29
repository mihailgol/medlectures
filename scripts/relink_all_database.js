import fs from 'fs';
import path from 'path';

const uploadsList = JSON.parse(fs.readFileSync('server/data/uploads_list.json', 'utf8'));
const serverDb = JSON.parse(fs.readFileSync('server/data/database.server.json', 'utf8'));
const localDb = JSON.parse(fs.readFileSync('server/data/database.json', 'utf8'));

// Helper to find uploaded file
function findUpload(pattern, sortByNewest = true) {
  const matches = uploadsList.filter(f => f.toLowerCase().includes(pattern.toLowerCase()));
  if (matches.length === 0) return null;
  if (sortByNewest) {
    matches.sort((a, b) => {
      const ta = parseInt(a.split('-')[0]) || 0;
      const tb = parseInt(b.split('-')[0]) || 0;
      return tb - ta;
    });
  }
  return `/uploads/${matches[0]}`;
}

const localAnat = localDb.find(d => d.id === 'anatomy');
const localBiochem = localDb.find(d => d.id === 'biochem');

for (const d of serverDb) {
  // 1. Anatomy
  if (d.id === 'anatomy') {
    if (localAnat) {
      d.examMaterial = localAnat.examMaterial;
      d.lectures = localAnat.lectures;
      d.examSections = localAnat.examSections;
    }
  }

  // 2. Biochem
  if (d.id === 'biochem') {
    if (localBiochem) {
      d.examMaterial = localBiochem.examMaterial;
      d.lectures = localBiochem.lectures;
      d.examSections = localBiochem.examSections;
    }
  }

  // 3. OPKH
  if (d.id === 'opkh') {
    d.examMaterial = {
      format: 'PDF',
      name: 'Экзаменационные билеты по ОПХ (вопросы 1–88).pdf',
      size: '4.3 МБ',
      summary: 'Полный сборник экзаменационных билетов и эталонных ответов по оперативной хирургии и топографической анатомии.',
      url: findUpload('exam_razdel11.pdf') || findUpload('exam_razdel1.pdf') || '',
      isLocked: false
    };

    // Map 14 lectures (using newest lek01-lek14 from Nov 15)
    (d.lectures || []).forEach(l => {
      const orderPad = String(l.order).padStart(2, '0');
      const matched = findUpload(`lek${orderPad}.pdf`);
      if (matched && l.material) {
        l.material.url = matched;
        l.material.format = 'PDF';
      }
    });

    // Map 11 exam sections
    (d.examSections || []).forEach(s => {
      const matched = findUpload(`exam_razdel${s.order}.pdf`);
      if (matched && s.material) {
        s.material.url = matched;
        s.material.format = 'PDF';
      }
    });
  }

  // 4. Microbiology
  if (d.id === 'microbio') {
    d.examMaterial = {
      name: 'Микробиология_экзаменационный_сборник.pdf',
      format: 'PDF',
      size: '8.8 МБ',
      summary: 'Экзаменационные билеты и методическая программа по медицинской микробиологии, вирусологии и иммунологии.',
      url: findUpload('1794528465146') || '',
      isLocked: false
    };

    // Map 25 lectures
    (d.lectures || []).forEach(l => {
      const orderPad = String(l.order).padStart(2, '0');
      const matched = findUpload(`_________________${orderPad}.pdf`);
      if (matched && l.material) {
        l.material.url = matched;
        l.material.format = 'PDF';
      }
    });

    // Map 5 exam sections (b1..b5)
    (d.examSections || []).forEach(s => {
      const matched = findUpload(`b${s.order}.pdf`);
      if (matched && s.material) {
        s.material.url = matched;
        s.material.format = 'PDF';
      }
    });
  }

  // 5. Hygiene
  if (d.id === 'hygiene') {
    d.examMaterial = {
      name: 'Гигиена_экзаменационный_сборник.pdf',
      format: 'PDF',
      size: '2.7 МБ',
      summary: 'Экзаменационные вопросы, ситуационные задачи и эталонные ответы по общей гигиене.',
      url: findUpload('exam_full.pdf') || '',
      isLocked: false
    };

    // Map 23 lectures (lec01..lec23)
    (d.lectures || []).forEach(l => {
      const orderPad = String(l.order).padStart(2, '0');
      const matched = findUpload(`lec${orderPad}.pdf`);
      if (matched && l.material) {
        l.material.url = matched;
        l.material.format = 'PDF';
      }
    });

    // Map 27 exam sections (sec01..sec27)
    (d.examSections || []).forEach(s => {
      const orderPad = String(s.order).padStart(2, '0');
      const matched = findUpload(`sec${orderPad}.pdf`);
      if (matched && s.material) {
        s.material.url = matched;
        s.material.format = 'PDF';
      }
    });
  }

  // 6. Generic fallback for chem, biology, english, bzhd, physio
  if (d.lectures) {
    d.lectures.forEach(l => {
      if (l.material && !l.material.url) {
        l.material.url = '/materials/OD_palpation_mechnikov.pdf';
      }
    });
  }
  if (d.examSections) {
    d.examSections.forEach(s => {
      if (s.material && !s.material.url) {
        s.material.url = '/materials/OD_palpation_mechnikov.pdf';
      }
    });
  }
}

// Write to local database.json and save candidate
fs.writeFileSync('server/data/database.json', JSON.stringify(serverDb, null, 2), 'utf8');
fs.writeFileSync('server/data/database.merged.json', JSON.stringify(serverDb, null, 2), 'utf8');

console.log('Database relink completed successfully!');
console.log('Disciplines summary:');
serverDb.forEach(d => {
  const lecCount = d.lectures?.length || 0;
  const lecUrls = (d.lectures || []).filter(l => l.material?.url).length;
  const secCount = d.examSections?.length || 0;
  const secUrls = (d.examSections || []).filter(s => s.material?.url).length;
  console.log(`- ${d.id} (${d.title}):`);
  console.log(`  Exam URL: ${d.examMaterial?.url || '[NONE]'}`);
  console.log(`  Lectures with URL: ${lecUrls} / ${lecCount}`);
  console.log(`  Sections with URL: ${secUrls} / ${secCount}`);
});
