import { Discipline, UserProfile, PaymentPlan } from '../types';

export const paymentPlans: PaymentPlan[] = [
  {
    id: 'semester',
    title: 'Семестр (4 месяца)',
    durationMonths: 4,
    price: 890,
    oldPrice: 1290,
    description: 'Полный доступ ко всем 11 дисциплинам на период учебного семестра и экзаменационной сессии.'
  },
  {
    id: 'year',
    title: 'Учебный год (10 месяцев)',
    durationMonths: 10,
    price: 1790,
    oldPrice: 2890,
    popular: true,
    badge: 'Хит продаж · Экономия 40%',
    description: 'Оптимальный план для сдачи зачетов, курсовых экзаменов и первичной аккредитации.'
  },
  {
    id: 'lifetime',
    title: 'Бессрочный доступ (Навсегда)',
    durationMonths: 120,
    price: 2990,
    oldPrice: 5990,
    badge: 'Максимум',
    description: 'Все 11 предметов, постоянные обновления базы тестов и доступ к материалам навсегда.'
  }
];

export const initialDisciplines: Discipline[] = [
  // 1. ХИМИЯ (Общая и биоорганическая химия)
  {
    id: 'chem',
    slug: 'chemistry',
    title: 'Общая и биоорганическая химия',
    shortCode: 'ХИМИЯ',
    iconName: 'flask',
    description: 'Буферные системы крови, кислотно-основное состояние (КОС), термодинамика биохимических реакций, биогенные элементы и строение биополимеров.',
    academicDepartment: 'Кафедра общей и биоорганической химии',
    lectures: [
      {
        id: 'chem-l1',
        order: 1,
        title: 'Буферные системы организма и кислотно-основное состояние (КОС)',
        subtitle: 'Бикарбонатный, фосфатный, белковый и гемоглобиновый буферы крови. Уравнение Гендерсона-Гассельбаха',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Химия_Буферные_Системы_КОС.pdf',
          format: 'PDF',
          size: '2.1 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Детальный разбор буферных систем крови (бикарбонатная, фосфатная, белковая, гемоглобиновая), емкости буферов, формулы Гендерсона-Гассельбаха для расчета pH, механизмов компенсации дыхательного и метаболического ацидоза и алкалоза.',
          fullContent: `## План лекции:
1. Понятие о кислотно-основном равновесии. Нормальные показатели pH плазмы крови (7.35–7.45).
2. Бикарбонатный буфер (H2CO3 / NaHCO3): механизм действия при избытке протонов и гидроксид-ионов. Роль дыхательной системы.
3. Фосфатный буфер (NaH2PO4 / Na2HPO4): локализация в клетках и почечных канальцах.
4. Белковый и гемоглобиновый буферы: амфотерность аминокислот, оксигемоглобин (HHbO2) как более сильная кислота по сравнению с дезоксигемоглобином (HHb).
5. Нарушения КОС: респираторный/метаболический ацидоз и алкалоз, показатели pCO2, HCO3-, BE (избыток оснований).

### Ключевые формулы и величины:
- Уравнение Гендерсона-Гассельбаха: pH = pKa + lg([A-] / [HA]).
- Для бикарбонатного буфера pKa = 6.1, соотношение [HCO3-] / [H2CO3] = 20:1 в норме.
- Критические границы совместимости жизни: pH 6.80 ... 7.80.`
        },
        quiz: {
          id: 'quiz-chem-l1',
          title: 'Тест: Буферные системы организма и КОС',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-chem-1',
              text: 'Какая буферная система обладает наибольшей буферной емкостью в цельной крови человека?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Гемоглобиновая буферная система (около 75% всей емкости крови)' },
                { id: 'opt-2', text: 'Фосфатная буферная система' },
                { id: 'opt-3', text: 'Ацетатная буферная система' },
                { id: 'opt-4', text: 'Лактатная буферная система' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Гемоглобиновый буфер составляет около 75% всей буферной емкости цельной крови благодаря высокому содержанию остатков гистидина и переходам гемоглобин-оксигемоглобин.'
            },
            {
              id: 'q-chem-2',
              text: 'Какое соотношение концентраций [HCO3-] к [CO2 / H2CO3] характерно для плазмы крови здорового человека при нормальном pH 7.40?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '20 : 1' },
                { id: 'opt-2', text: '1 : 1' },
                { id: 'opt-3', text: '10 : 1' },
                { id: 'opt-4', text: '1 : 20' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'По уравнению Гендерсона-Гассельбаха при pH = 7.4 и pKa = 6.1 lg([HCO3-]/[H2CO3]) = 1.3, что соответствует соотношению 20:1.'
            },
            {
              id: 'q-chem-3',
              text: 'Какие факторы приводят к развитию декомпенсированного метаболического ацидоза? (Выберите все верные)',
              type: 'multiple',
              options: [
                { id: 'opt-1', text: 'Накопление кетоновых тел при тяжелом сахарном диабете (диабетический кетоацидоз)' },
                { id: 'opt-2', text: 'Лактатацидоз при гипоксии и анаэробном гликолизе' },
                { id: 'opt-3', text: 'Потеря гидрокарбоната при профузной диарее' },
                { id: 'opt-4', text: 'Истерическая гипервентиляция легких' }
              ],
              correctOptionIds: ['opt-1', 'opt-2', 'opt-3'],
              explanation: 'Кетоацидоз, лактатацидоз и потеря щелочного кишечного сока с диареей — классические причины метаболического ацидоза. Гипервентиляция приводит к дыхательному алкалозу.'
            }
          ]
        }
      },
      {
        id: 'chem-l2',
        order: 2,
        title: 'Биогенные s-, p-, d-элементы, комплексоны и хелатотерапия',
        subtitle: 'Координационные соединения, металлоферменты (Fe, Cu, Zn) и токсичность тяжелых металлов',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Химия_Комплексоны_Хелатотерапия.pdf',
          format: 'PDF',
          size: '1.8 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Изучение биороли катионов Fe2+/Fe3+, Cu2+, Zn2+, строения гема и цинковых пальцев. Применение этилендиаминтетрауксусной кислоты (ЭДТА, трилон Б), унитиола и дефероксамина при отравлениях свинцом, ртутью и гемосидерозе.',
          fullContent: `## Ключевые разделы лекции:
1. Классификация микро- и макроэлементов организма (Вернадский).
2. Строение координационных соединений: комплексообразователь, дентатность лигандов, хелатный эффект.
3. Железо (Fe): порфириновый комплекс гема, ферритин и трансферрин. Нарушения обмена (анемии, гемохроматоз).
4. Цинк (Zn): кофактор карбоангидразы, алкогольдегидрогеназы и ДНК-связывающих доменов («цинковые пальцы»).
5. Антидотная хелатотерапия:
   - Дефероксамин — избирательный хелатор Fe3+.
   - D-пеницилламин (купренил) — элиминация меди при болезни Вильсона-Коновалова.
   - ЭДТА (тетацин-кальций) — при интоксикации свинцом (Pb2+).`
        },
        quiz: {
          id: 'quiz-chem-l2',
          title: 'Тест: Биогенные элементы и хелатотерапия',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-chem-4',
              text: 'Какой хелатирующий препарат является специфическим антидотом при отравлении солями железа и гемосидерозе?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Дефероксамин' },
                { id: 'opt-2', text: 'Унитиол' },
                { id: 'opt-3', text: 'Атропин' },
                { id: 'opt-4', text: 'Налоксон' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Дефероксамин образует устойчивый нетоксичный комплекс ферриоксамин с ионами трехвалентного железа, выводящийся с мочой.'
            },
            {
              id: 'q-chem-5',
              text: 'Какова дентатность аниона этилендиаминтетраацетата (ЭДТА) при образовании октаэдрических хелатных комплексов?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Гексадентатный (6 координационных связей через 2 атома N и 4 атома O)' },
                { id: 'opt-2', text: 'Монодентатный' },
                { id: 'opt-3', text: 'Бидентатный' },
                { id: 'opt-4', text: 'Тридентатный' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'ЭДТА4- является классическим гексадентатным лигандом, замыкающим вокруг катиона металла 5 устойчивых гетероциклов.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'chem-exam-sec1',
        order: 1,
        title: 'Билет 1: Кислотно-основное состояние и буферные растворы',
        description: 'Вопросы теории протолитических равновесий, буферной емкости и клинической интерпретации газов артериальной крови.',
        material: {
          name: 'Экзамен_Химия_Билет1_КОС.pdf',
          format: 'PDF',
          size: '1.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Экзаменационный билет включает клиническую задачу на интерпретацию анализа газов крови и расчет буферной емкости.',
          fullContent: `Вопрос 1. Определение буферного действия.
Вопрос 2. Уравнение Гендерсона-Гассельбаха для расчета pH.
Вопрос 3. Задача: у пациента pCO2 25 мм рт. ст., pH 7.52, HCO3- 21 ммоль/л. Определите тип нарушения КОС.`
        },
        quiz: {
          id: 'quiz-chem-exam-1',
          title: 'Экзаменационный тест: Кислотно-основное равновесие',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-chem-ex-1',
              text: 'Какое состояние характеризуется повышением pH выше 7.45 при первичном снижении парциального давления углекислого газа (pCO2)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Дыхательный (респираторный) алкалоз' },
                { id: 'opt-2', text: 'Метаболический ацидоз' },
                { id: 'opt-3', text: 'Метаболический алкалоз' },
                { id: 'opt-4', text: 'Дыхательный ацидоз' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Снижение pCO2 в результате гипервентиляции приводит к сдвигу равновесия бикарбонатного буфера влево и развитию дыхательного алкалоза.'
            }
          ]
        }
      },
      {
        id: 'chem-exam-sec2',
        order: 2,
        title: 'Билет 2: Коллигативные свойства растворов и токсикология элементов',
        description: 'Осмолярность плазмы крови, онкотическое давление белков, мембранные равновесия Доннана и антидоты.',
        material: {
          name: 'Экзамен_Химия_Билет2_Осмос.pdf',
          format: 'PDF',
          size: '1.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Теоретические основы осмотического давления по Вант-Гоффу, расчет изотоничности инфузионных растворов (0.9% NaCl, 5% глюкоза).',
          fullContent: `Вопрос 1. Закон Вант-Гоффа для разбавленных растворов неэлектролитов и электролитов.
Вопрос 2. Осмолярность и осмоляльность сыворотки крови (норма 285–295 мосм/кг).
Вопрос 3. Онкотическое давление плазмы (альбумины) и патогенез онкотических отеков.`
        },
        quiz: {
          id: 'quiz-chem-exam-2',
          title: 'Экзаменационный тест: Коллигативные свойства растворов',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-chem-ex-2',
              text: 'Какова физиологическая осмолярность сыворотки крови человека в норме?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '285–295 мосм/л' },
                { id: 'opt-2', text: '120–150 мосм/л' },
                { id: 'opt-3', text: '400–450 мосм/л' },
                { id: 'opt-4', text: '50–70 мосм/л' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Нормальная осмолярность плазмы составляет 285–295 мосм/л, обеспечивается преимущественно катионами Na+ и анионами Cl- и HCO3-.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-chem-final-course',
      title: 'Итоговый зачетный тест по курсу медицинской химии',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-chem-fc-1',
          text: 'Какой водный раствор хлорида натрия является изотоничным по отношению к плазме крови человека?',
          type: 'single',
          options: [
            { id: 'opt-1', text: '0.9% раствор NaCl' },
            { id: 'opt-2', text: '10% раствор NaCl' },
            { id: 'opt-3', text: '0.05% раствор NaCl' },
            { id: 'opt-4', text: '5.0% раствор NaCl' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Изотонический 0.9% раствор NaCl (физиологический раствор) обладает осмолярностью около 308 мосм/л, равной осмолярности плазмы.'
        },
        {
          id: 'q-chem-fc-2',
          text: 'Какие металлы входят в каталитический центр супероксиддисмутазы (СОД) человека?',
          type: 'multiple',
          options: [
            { id: 'opt-1', text: 'Медь (Cu)' },
            { id: 'opt-2', text: 'Цинк (Zn)' },
            { id: 'opt-3', text: 'Марганец (Mn)' },
            { id: 'opt-4', text: 'Свинец (Pb)' }
          ],
          correctOptionIds: ['opt-1', 'opt-2', 'opt-3'],
          explanation: 'Цитозольная СОД1 содержит Cu и Zn, а митохондриальная СОД2 содержит Mn. Свинец является токсичным ингибитором.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-chem-final-exam',
      title: 'Экзаменационный тест: Общая и биоорганическая химия',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-chem-fe-1',
          text: 'Какое соединение образуется при взаимодействии гемоглобина с угарным газом (CO)?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Карбоксигемоглобин (HbCO)' },
            { id: 'opt-2', text: 'Карбгемоглобин (HbCO2)' },
            { id: 'opt-3', text: 'Метгемоглобин (MetHb)' },
            { id: 'opt-4', text: 'Оксигемоглобин (HbO2)' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Сродство гемоглобина к угарному газу в 200–250 раз превышает сродство к кислороду, образуя прочный комплекс карбоксигемоглобин (HbCO).'
        }
      ]
    }
  },

  // 2. АНГЛИЙСКИЙ ЯЗЫК (Медицинский английский)
  {
    id: 'english',
    slug: 'medical-english',
    title: 'Медицинский английский язык',
    shortCode: 'АНГЛ ЯЗЫК',
    iconName: 'languages',
    description: 'Профессиональная медицинская терминология, греко-латинские основы, опрос пациента (History Taking), клинические аббревиатуры и протоколы SOAP.',
    academicDepartment: 'Кафедра иностранных языков',
    lectures: [
      {
        id: 'english-l1',
        order: 1,
        title: 'Medical Terminology, Greek-Latin Roots and Affixes',
        subtitle: 'Anatomy and Pathology Prefixes, Combining Forms, and Diagnostic Suffixes',
        durationMinutes: 45,
        material: {
          name: 'Medical_English_Terminology_Roots.pdf',
          format: 'PDF',
          size: '1.9 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Comprehensive analysis of medical affixes: prefixes (brady-, tachy-, dys-, oligo-, poly-), roots (cardio-, nephro-, gastro-, osteo-, pneumo-), and suffixes (-itis, -ectomy, -oma, -megaly, -scopy, -rrhagia).',
          fullContent: `## Lecture Outline:
1. Etymological origins of modern medical terminology (Ancient Greek and Latin influence).
2. Word anatomy: prefix + root/combining form + suffix.
3. Common surgical and diagnostic suffixes:
   - -ectomy: surgical excision or resection (e.g., appendectomy).
   - -ostomy: surgical creation of an artificial opening (e.g., colostomy).
   - -otomy: surgical incision (e.g., laparotomy).
   - -plasty: surgical reconstruction or repair (e.g., rhinoplasty).
4. Directional terms in English: anterior/posterior, superior/inferior, medial/lateral, proximal/distal.
5. Common clinical acronyms: BP (blood pressure), HR (heart rate), CBC (complete blood count), ICU (intensive care unit).`
        },
        quiz: {
          id: 'quiz-english-l1',
          title: 'Quiz: Medical Terminology and Roots',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-eng-1',
              text: 'Which surgical suffix indicates the creation of a new, artificial opening to the outside of the body?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '-ostomy (e.g., tracheostomy, colostomy)' },
                { id: 'opt-2', text: '-ectomy' },
                { id: 'opt-3', text: '-otomy' },
                { id: 'opt-4', text: '-plasty' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Suffix "-ostomy" refers to surgical creation of a stoma (opening), whereas "-otomy" is merely cutting into tissue, and "-ectomy" is total removal.'
            },
            {
              id: 'q-eng-2',
              text: 'What does the clinical term "dyspnea" mean in English medical practice?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Shortness of breath / difficulty breathing' },
                { id: 'opt-2', text: 'Difficulty swallowing' },
                { id: 'opt-3', text: 'Painful urination' },
                { id: 'opt-4', text: 'Rapid heart rate' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Dyspnea (dys- + -pnea) translates to difficult or labored breathing / shortness of breath.'
            },
            {
              id: 'q-eng-3',
              text: 'Match medical abbreviations with their clinical definitions: (Select all true statements)',
              type: 'multiple',
              options: [
                { id: 'opt-1', text: 'PO stands for "per os" (by mouth / oral administration)' },
                { id: 'opt-2', text: 'PRN stands for "pro re nata" (as needed / according to circumstance)' },
                { id: 'opt-3', text: 'NPO stands for "nil per os" (nothing by mouth)' },
                { id: 'opt-4', text: 'STAT means non-urgent elective procedure' }
              ],
              correctOptionIds: ['opt-1', 'opt-2', 'opt-3'],
              explanation: 'PO, PRN, and NPO are standard Latin-derived clinical orders. STAT means immediately / urgent (from Latin "statim").'
            }
          ]
        }
      },
      {
        id: 'english-l2',
        order: 2,
        title: 'Clinical Communication and Patient History Taking',
        subtitle: 'SOAP Note Architecture, Chief Complaint, and Doctor-Patient Dialogue',
        durationMinutes: 45,
        material: {
          name: 'Medical_English_History_Taking_SOAP.pdf',
          format: 'PDF',
          size: '2.0 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Step-by-step methodology for conducting medical interviews in English: opening rapport, chief complaint (CC), history of present illness (HPI, OPQRST mnemonic), past medical history (PMH), and SOAP note documentation.',
          fullContent: `## Clinical Communication Framework:
1. Patient Greeting and Identification: "Good morning, Mr. Davis. I am Dr. Miller."
2. Eliciting Chief Complaint (CC): "What brought you to the clinic today?", "How can I help you today?"
3. OPQRST Mnemonic for Symptom Analysis:
   - O: Onset (When did the pain start?)
   - P: Provocation / Palliation (What makes it worse or better?)
   - Q: Quality (Is the pain sharp, dull, burning, or crushing?)
   - R: Radiation (Does the pain spread anywhere else?)
   - S: Severity (On a scale of 1 to 10, how severe is it?)
   - T: Timing (Is it constant or intermittent?)
4. SOAP Note Standard:
   - S (Subjective): Patient narrative, symptoms, CC, HPI.
   - O (Objective): Physical exam findings, vital signs, lab/radiology results.
   - A (Assessment): Differential diagnoses, clinical reasoning.
   - P (Plan): Medications, further testing, consults, patient education.`
        },
        quiz: {
          id: 'quiz-english-l2',
          title: 'Quiz: Clinical History Taking and SOAP',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-eng-4',
              text: 'In the OPQRST pain assessment mnemonic, what does the letter "Q" represent?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Quality (character of the pain, e.g., burning, throbbing, sharp)' },
                { id: 'opt-2', text: 'Quantity of analgesics taken' },
                { id: 'opt-3', text: 'Questionnaire score' },
                { id: 'opt-4', text: 'Quickness of diagnosis' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Quality describes how the symptom feels to the patient (sharp, dull, stabbing, squeezing).'
            },
            {
              id: 'q-eng-5',
              text: 'Under which section of a SOAP note should a physician document auscultated pulmonary crackles and blood pressure values?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'O (Objective)' },
                { id: 'opt-2', text: 'S (Subjective)' },
                { id: 'opt-3', text: 'A (Assessment)' },
                { id: 'opt-4', text: 'P (Plan)' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Vital signs, physical exam findings, and diagnostic reports belong in the Objective section.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'eng-exam-sec1',
        order: 1,
        title: 'Exam Ticket 1: Clinical Case Presentation and Diagnosis',
        description: 'Case presentation in English: Cardiovascular symptoms, differential diagnosis, and patient communication.',
        material: {
          name: 'Exam_Ticket_English_Cardiology_Case.pdf',
          format: 'PDF',
          size: '1.3 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Clinical case of a 62-year-old male presenting with substernal chest pressure radiating to the left jaw and diaphoresis.',
          fullContent: `Case vignette: A 62-year-old male presents to the Emergency Department complaining of severe substernal chest pressure of 2 hours duration, radiating to his left shoulder and jaw, accompanied by diaphoresis and nausea.`
        },
        quiz: {
          id: 'quiz-eng-exam-1',
          title: 'Exam Test: Clinical Case Presentation',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-eng-ex-1',
              text: 'What is the most likely acute English diagnostic term for substernal chest pain radiating to the left arm and jaw?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Acute Myocardial Infarction / Angina Pectoris' },
                { id: 'opt-2', text: 'Acute appendicitis' },
                { id: 'opt-3', text: 'Tension headache' },
                { id: 'opt-4', text: 'Gastroenteritis' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Substernal pressure radiating to the left shoulder, jaw, with diaphoresis is the hallmark presentation of acute myocardial infarction.'
            }
          ]
        }
      },
      {
        id: 'eng-exam-sec2',
        order: 2,
        title: 'Exam Ticket 2: Anatomical Terminology and Directional Planes',
        description: 'Terminology of body planes, anatomical regions, and musculoskeletal system in English.',
        material: {
          name: 'Exam_Ticket_English_Anatomical_Planes.pdf',
          format: 'PDF',
          size: '1.1 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Review of transverse, sagittal, coronal planes, proximal vs distal relations, and terminology of internal organs.',
          fullContent: `Section 1. Identify coronal and sagittal section planes on CT images.
Section 2. Explain the term "contralateral hemiparesis" in English.`
        },
        quiz: {
          id: 'quiz-eng-exam-2',
          title: 'Exam Test: Anatomical Terminology in English',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-eng-ex-2',
              text: 'Which anatomical plane divides the human body into anterior (front) and posterior (back) portions?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Coronal (frontal) plane' },
                { id: 'opt-2', text: 'Sagittal plane' },
                { id: 'opt-3', text: 'Transverse (axial) plane' },
                { id: 'opt-4', text: 'Oblique plane' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'The coronal (frontal) plane divides the body into ventral/anterior and dorsal/posterior parts.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-eng-final-course',
      title: 'Final Course Test: Medical English Proficiency',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-eng-fc-1',
          text: 'What is the correct English term for surgical removal of the gallbladder?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Cholecystectomy' },
            { id: 'opt-2', text: 'Colectomy' },
            { id: 'opt-3', text: 'Cystoscopy' },
            { id: 'opt-4', text: 'Cholangitis' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Cholecystectomy (cholecyst/o = gallbladder + -ectomy = excision) is the surgical removal of the gallbladder.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-eng-final-exam',
      title: 'State Exam Test: Medical English Translation and Terminology',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-eng-fe-1',
          text: 'Which symptom is defined as "difficulty or pain during swallowing"?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Dysphagia' },
            { id: 'opt-2', text: 'Dysphasia' },
            { id: 'opt-3', text: 'Dyspepsia' },
            { id: 'opt-4', text: 'Dysuria' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Dysphagia means swallowing difficulty (phag/o = swallow/eat). Dysphasia relates to speech impairment.'
        }
      ]
    }
  },

  // 3. БИОЛОГИЯ (Биос / Медицинская биология и общая генетика)
  {
    id: 'biology',
    slug: 'medical-biology',
    title: 'Медицинская биология и генетика',
    shortCode: 'БИОЛОГИЯ',
    iconName: 'dna',
    description: 'Цитогенетика человека, кариотипирование, хромосомные аномалии, типы наследования моногенных болезней и медицинская паразитология (простейшие и гельминты).',
    academicDepartment: 'Кафедра медицинской биологии и генетики',
    lectures: [
      {
        id: 'biology-l1',
        order: 1,
        title: 'Молекулярные основы наследственности и хромосомные синдромы',
        subtitle: 'Строение хромосом, Денверская классификация кариотипа и анеуплоидии (синдромы Дауна, Эдвардса, Клайнфельтера)',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Биология_Хромосомы_Цитогенетика.pdf',
          format: 'PDF',
          size: '2.3 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Нормальный кариотип человека (46,XX и 46,XY), классификация хромосом по группам A-G. Механизмы нерасхождения хромосом в мейозе: трисомия 21 (синдром Дауна), трисомия 18 (синдром Эдвардса), трисомия 13 (синдром Патау), 47,XXY (синдром Клайнфельтера), 45,X0 (синдром Шерешевского-Тернера).',
          fullContent: `## План лекции:
1. Строение метафазной хромосомы: хроматиды, центромера (первичная перетяжка), теломеры, ядрышковый организатор.
2. Денверская классификация: 23 пары хромосом, разделенные на 7 групп (A: 1-3, B: 4-5, C: 6-12+X, D: 13-15, E: 16-18, F: 19-20, G: 21-22+Y).
3. Методы дифференциального окрашивания (G-, Q-, C-бэндинг).
4. Хромосомные болезни:
   - Синдром Дауна: кариотип 47,XX,+21 или 47,XY,+21. Брахицефалия, эпикантус, монголоидный разрез глаз, четырехпальцевая поперечная ладонная складка, пороки сердца.
   - Синдром Клайнфельтера: 47,XXY. Высокий рост, евнухоидные пропорции, гинекомастия, бесплодие (азооспермия).
   - Синдром Шерешевского-Тернера: 45,X0. Низкий рост, крыловидные складки шеи (pterygium colli), первичная аменорея.`
        },
        quiz: {
          id: 'quiz-biology-l1',
          title: 'Тест: Хромосомные болезни и цитогенетика',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-bio-1',
              text: 'Какой кариотип характерен для синдрома Шерешевского-Тернера у женщин?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '45,X0' },
                { id: 'opt-2', text: '47,XX,+21' },
                { id: 'opt-3', text: '47,XXY' },
                { id: 'opt-4', text: '47,XXX' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Синдром Шерешевского-Тернера — единственная жизнеспособная моносомия у человека с кариотипом 45,X0.'
            },
            {
              id: 'q-bio-2',
              text: 'К какой группе по Денверской классификации относятся мелкие акроцентрические хромосомы 21 и 22 пар?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Группа G' },
                { id: 'opt-2', text: 'Группа A' },
                { id: 'opt-3', text: 'Группа C' },
                { id: 'opt-4', text: 'Группа E' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Группа G включает самые мелкие акроцентрические аутосомы 21 и 22, а также Y-хромосому.'
            },
            {
              id: 'q-bio-3',
              text: 'Какие клинические признаки характерны для синдрома Клайнфельтера (47,XXY)? (Выберите все верные)',
              type: 'multiple',
              options: [
                { id: 'opt-1', text: 'Высокий рост с евнухоидными пропорциями тела' },
                { id: 'opt-2', text: 'Гинекомастия и гипогонадизм' },
                { id: 'opt-3', text: 'Нарушение сперматогенеза и бесплодие' },
                { id: 'opt-4', text: 'Крыловидные складки кожи на шее и первичная аменорея' }
              ],
              correctOptionIds: ['opt-1', 'opt-2', 'opt-3'],
              explanation: 'Крыловидные складки и аменорея — черты синдрома Тернера. Для синдрома Клайнфельтера типичны гинекомастия, бесплодие и высокий рост.'
            }
          ]
        }
      },
      {
        id: 'biology-l2',
        order: 2,
        title: 'Медицинская паразитология: протозоозы и гельминтозы человека',
        subtitle: 'Малярийный плазмодий, токсоплазма, аскаридоз, эхинококкоз: жизненные циклы и инвазионные стадии',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Биология_Паразитология_Гельминты.pdf',
          format: 'PDF',
          size: '2.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Жизненные циклы Plasmodium vivax/falciparum (окончательный хозяин — комар Anopheles, промежуточный — человек, эритроцитарная шизогония), Toxoplasma gondii, классификация гельминтов (нематоды, цестоды, трематоды) и методы лабораторной диагностики.',
          fullContent: `## Ключевые паразитарные инвазии:
1. Малярия (Plasmodium vivax, falciparum, malariae, ovale):
   - Спорогония (половой цикл) — в организме самки комара рода Anopheles.
   - Тканевая шизогония в гепатоцитах -> Эритроцитарная шизогония (выход мерозоитов вызывает малярийный пароксизм: озноб, жар, пот).
2. Токсоплазмоз (Toxoplasma gondii):
   - Окончательный хозяин — кошачьи (выделяют ооцисты).
   - Опасность для беременных: трансплацентарный переход вызывает врожденный токсоплазмоз (триада Сэбина: гидроцефалия, хориоретинит, кальцификаты мозга).
3. Эхинококкоз (Echinococcus granulosus):
   - Человек — промежуточный хозяин (образуются гидатидные кисты в печени и легких).
   - Окончательный хозяин — собаки, волки.`
        },
        quiz: {
          id: 'quiz-biology-l2',
          title: 'Тест: Медицинская паразитология',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-bio-4',
              text: 'Кто является окончательным (дефинитивным) хозяином возбудителя малярии (Plasmodium)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Самка малярийного комара рода Anopheles' },
                { id: 'opt-2', text: 'Человек' },
                { id: 'opt-3', text: 'Клещ рода Ixodes' },
                { id: 'opt-4', text: 'Кошка' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Окончательным хозяином паразита называется организм, в котором происходит половой процесс (спорогония). У плазмодия это самка комара Anopheles.'
            },
            {
              id: 'q-bio-5',
              text: 'Какая инвазионная стадия печеночного сосальщика (Fasciola hepatica) опасна для заражения человека?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Адолескарий (на водных растениях или поверхности воды)' },
                { id: 'opt-2', text: 'Мирацидий' },
                { id: 'opt-3', text: 'Церкарий' },
                { id: 'opt-4', text: 'Спороциста' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Человек заражается фасциолезом при заглатывании адолескариев с некипяченой водой или щавелем/зеленью из заболоченных мест.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'bio-exam-sec1',
        order: 1,
        title: 'Билет 1: Моногенные болезни и генеалогический метод',
        description: 'Типы наследования: аутосомно-доминантный, аутосомно-рецессивный, X-сцепленный; критерии составления родословной.',
        material: {
          name: 'Экзамен_Биология_Билет1_Генетика.pdf',
          format: 'PDF',
          size: '1.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Разбор типов наследования: фенилкетонурия, гемофилия А, дальтонизм, синдром Марфана, ахондроплазия.',
          fullContent: `Критерии X-сцепленного рецессивного наследования:
- Болеют преимущественно мужчины.
- Признак передается от больного деда через здоровую дочь-носительницу к 50% внуков-мальчиков.
- Отсутствует передача от отца к сыну.`
        },
        quiz: {
          id: 'quiz-bio-exam-1',
          title: 'Экзаменационный тест: Медицинская генетика',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-bio-ex-1',
              text: 'Какой тип наследования характерен для гемофилии А и дальтонизма?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'X-сцепленный рецессивный' },
                { id: 'opt-2', text: 'Аутосомно-доминантный' },
                { id: 'opt-3', text: 'Аутосомно-рецессивный' },
                { id: 'opt-4', text: 'Y-сцепленный (голандрический)' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Гены факторов свертывания VIII (гемофилия А) и зрительных пигментов локализованы в X-хромосоме и наследуются рецессивно.'
            }
          ]
        }
      },
      {
        id: 'bio-exam-sec2',
        order: 2,
        title: 'Билет 2: Экология паразитов и природно-очаговые инвазии',
        description: 'Учение академика Павловского о природной очаговости; трансмиссивные протозоозы и гельминтозы.',
        material: {
          name: 'Экзамен_Биология_Билет2_Очаговость.pdf',
          format: 'PDF',
          size: '1.1 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Компоненты природного очага: возбудитель, доноры возбудителя (дикие животные), переносчики (членистоногие), природный биотоп.',
          fullContent: `Примеры природно-очаговых заболеваний: таежный клещевой энцефалит, кожный лейшманиоз, чума, описторхоз, дифиллоботриоз.`
        },
        quiz: {
          id: 'quiz-bio-exam-2',
          title: 'Экзаменационный тест: Природная очаговость болезней',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-bio-ex-2',
              text: 'Кто является специфическим переносчиком возбудителей кожного и висцерального лейшманиоза?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Москиты рода Phlebotomus' },
                { id: 'opt-2', text: 'Слепня рода Tabanus' },
                { id: 'opt-3', text: 'Блохи Xenopsylla cheopis' },
                { id: 'opt-4', text: 'Комары Culex' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Переносчиками простейших рода Leishmania служат мелкие кровососущие двукрылые насекомые — москиты (Phlebotomus).'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-bio-final-course',
      title: 'Итоговый зачетный тест по биологии и генетике',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-bio-fc-1',
          text: 'Сколько аутосом содержится в соматической клетке здорового человека?',
          type: 'single',
          options: [
            { id: 'opt-1', text: '44 аутосомы (22 пары)' },
            { id: 'opt-2', text: '46 аутосом' },
            { id: 'opt-3', text: '23 аутосомы' },
            { id: 'opt-4', text: '2 аутосомы' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'В кариотипе человека из 46 хромосом 44 являются аутосомами и 2 — половыми хромосомами (XX или XY).'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-bio-final-exam',
      title: 'Экзаменационный тест: Медицинская биология и генетика',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-bio-fe-1',
          text: 'При каком гельминтозе человек может выступать одновременно и окончательным, и промежуточным хозяином?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Тениоз (свиной цепень, Taenia solium) — опасность цистицеркоза' },
            { id: 'opt-2', text: 'Аскаридоз' },
            { id: 'opt-3', text: 'Описторхоз' },
            { id: 'opt-4', text: 'Энтеробиоз' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'При тениозе половозрелая особь паразитирует в кишечнике (человек — дефинитивный хозяин), а при аутоинвазии онкосферами развиваются цистицерки в мозге и мышцах (промежуточный хозяин).'
        }
      ]
    }
  },

  // 4. АНАТОМИЯ (Анат / Анатомия человека)
  {
    id: 'anatomy',
    slug: 'anatomy',
    title: 'Анатомия человека',
    shortCode: 'АНАТОМИЯ',
    iconName: 'bone',
    description: 'Нормальная анатомия костно-мышечной системы, краниология, спланхнология, сердечно-сосудистая система и проводящие пути ЦНС.',
    academicDepartment: 'Кафедра анатомии человека',
    lectures: [
      {
        id: 'anatomy-l1',
        order: 1,
        title: 'Остеология и краниология: топография черепа и височно-нижнечелюстной сустав',
        subtitle: 'Контрфорсы черепа, крыловидно-небная ямка, отверстия основания черепа и черепные нервы',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Анатомия_Краниология_Череп.pdf',
          format: 'PDF',
          size: '2.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Полости мозгового и лицевого черепа, сообщение крыловидно-небной ямки с глазницей, полостью носа, рта и средней черепной ямкой. Отверстия основания черепа (foramen ovale, spinosum, rotundum, jugulare) и структуры, проходящие через них.',
          fullContent: `## Ключевые анатомические образования:
1. Крыловидно-небная ямка (fossa pterygopalatina):
   - 5 сообщений: с глазницей (нижняя глазничная щель), полостью носа (клиновидно-небное отверстие), полостью рта (большой небный канал), средней черепной ямкой (круглое отверстие), наружным основанием черепа (крыловидный канал).
2. Височно-нижнечелюстной сустав (articulatio temporomandibularis):
   - Комбинированный, комплексный (наличие intraarticular meniscus/discus articularis).
3. Топография яремного отверстия (foramen jugulare):
   - Проходят IX (языкоглоточный), X (блуждающий), XI (добавочный) нервы и внутренняя яремная вена.`
        },
        quiz: {
          id: 'quiz-anatomy-l1',
          title: 'Тест: Краниология и топография черепа',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-anat-1',
              text: 'Через какое отверстие основания черепа вторая ветвь тройничного нерва (n. maxillaris) выходит в крыловидно-небную ямку?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Круглое отверстие (foramen rotundum)' },
                { id: 'opt-2', text: 'Овальное отверстие (foramen ovale)' },
                { id: 'opt-3', text: 'Остистое отверстие (foramen spinosum)' },
                { id: 'opt-4', text: 'Рваное отверстие (foramen lacerum)' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'N. maxillaris (V2) проходит через foramen rotundum, V3 (n. mandibularis) — через foramen ovale, a. meningea media — через foramen spinosum.'
            },
            {
              id: 'q-anat-2',
              text: 'Какие черепные нервы выходят из полости черепа через яремное отверстие (foramen jugulare)? (Выберите все верные)',
              type: 'multiple',
              options: [
                { id: 'opt-1', text: 'IX пара — языкоглоточный нерв (n. glossopharyngeus)' },
                { id: 'opt-2', text: 'X пара — блуждающий нерв (n. vagus)' },
                { id: 'opt-3', text: 'XI пара — добавочный нерв (n. accessorius)' },
                { id: 'opt-4', text: 'XII пара — подъязычный нерв (n. hypoglossus)' }
              ],
              correctOptionIds: ['opt-1', 'opt-2', 'opt-3'],
              explanation: 'Через яремное отверстие выходят IX, X и XI пары. XII пара выходит через canalis nervi hypoglossi.'
            }
          ]
        }
      },
      {
        id: 'anatomy-l2',
        order: 2,
        title: 'Анатомия сердца и сосудов: камеры, клапанный аппарат и кровоснабжение миокарда',
        subtitle: 'Правая и левая венечные артерии, проводящая система, проекция клапанов на переднюю грудную стенку',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Анатомия_Сердце_Венечные_Артерии.pdf',
          format: 'PDF',
          size: '2.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Морфология предсердий и желудочков, сосочковые мышцы, сухожильные нити, трикуспидальный и митральный клапаны, аортальный и легочный клапаны. Бассейны a. coronaria dextra et sinistra, типы кровоснабжения сердца.',
          fullContent: `## Морфология сердца:
1. Камеры сердца: правое предсердие (овальная ямка, венечный синус), правый желудочек (наджелудочковый гребень, 3 створки), левое предсердие (4 легочные вены), левый желудочек (наибольшая толщина миокарда 10–12 мм).
2. Венечное кровоснабжение:
   - Левая венечная артерия (LCA): ствол делится на переднюю межжелудочковую (LAD) и огибающую (LCx) ветви. Кровоснабжает переднюю стенку ЛЖ, верхушку и 2/3 межжелудочковой перегородки.
   - Правая венечная артерия (RCA): отдает заднюю межжелудочковую ветвь (PDA). Кровоснабжает ПЖ, заднюю стенку ЛЖ и СА-/АВ-узлы.`
        },
        quiz: {
          id: 'quiz-anatomy-l2',
          title: 'Тест: Анатомия сердца и венечных сосудов',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-anat-3',
              text: 'Какая ветвь левой венечной артерии проходит в передней межжелудочковой борозде сердца к верхушке?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Передняя межжелудочковая ветвь (ramus interventricularis anterior / LAD)' },
                { id: 'opt-2', text: 'Огибающая ветвь (ramus circumflexus)' },
                { id: 'opt-3', text: 'Правая краевая ветвь' },
                { id: 'opt-4', text: 'Ветвь синусно-предсердного узла' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Передняя межжелудочковая ветвь (LAD) спускается по sulcus interventricularis anterior к incisura apicis cordis.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'anat-exam-sec1',
        order: 1,
        title: 'Билет 1: Анатомия центральной нервной системы и проводящие пути',
        description: 'Пирамидный корково-спинномозговой тракт, спиноталамические пути, глубокая проприоцептивная чувствительность (пучки Голля и Бурдаха).',
        material: {
          name: 'Экзамен_Анатомия_Билет1_ЦНС.pdf',
          format: 'PDF',
          size: '1.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Ход tractus corticospinalis lateralis et anterior, перекрест в продолговатом мозге (decussatio pyramidum), синтопия внутренней капсулы.',
          fullContent: `Колено внутренней капсулы: tractus corticonuclearis.
Передние 2/3 заднего бедра: tractus corticospinalis.
Задняя треть заднего бедра: чувствительные тракты (tractus thalamocorticalis), зрительная лучистость Грасьоле.`
        },
        quiz: {
          id: 'quiz-anat-exam-1',
          title: 'Экзаменационный тест: Проводящие пути ЦНС',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-anat-ex-1',
              text: 'Где происходит перекрест волокон латерального корково-спинномозгового (пирамидного) пути?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'В нижнем отделе продолговатого мозга (decussatio pyramidum)' },
                { id: 'opt-2', text: 'В среднем мозге на уровне ножек' },
                { id: 'opt-3', text: 'В мосту мозга' },
                { id: 'opt-4', text: 'В спинном мозге на каждом сегментарном уровне' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Около 80-85% волокон пирамидного тракта перекрещиваются на границе продолговатого и спинного мозга в области перекреста пирамид.'
            }
          ]
        }
      },
      {
        id: 'anat-exam-sec2',
        order: 2,
        title: 'Билет 2: Анатомия дыхательной и пищеварительной систем',
        description: 'Бронхиальное дерево, доли и сегменты легких, топография двенадцатиперстной кишки и поджелудочной железы.',
        material: {
          name: 'Экзамен_Анатомия_Билет2_Спланхнология.pdf',
          format: 'PDF',
          size: '1.3 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: '10 бронхолегочных сегментов правого легкого и 9-10 левого. Синтопия головки, тела и хвоста pancreas.',
          fullContent: `Строение корня легкого:
Справа сверху вниз: БАВ (бронх, артерия, вены).
Слева сверху вниз: АБВ (артерия, бронх, вены).`
        },
        quiz: {
          id: 'quiz-anat-exam-2',
          title: 'Экзаменационный тест: Спланхнология',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-anat-ex-2',
              text: 'Каково взаимное расположение элементов корня правого легкого сверху вниз?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Главный бронх, легочная артерия, легочные вены (БАВ)' },
                { id: 'opt-2', text: 'Легочная артерия, главный бронх, легочные вены (АБВ)' },
                { id: 'opt-3', text: 'Легочные вены, легочная артерия, бронх' },
                { id: 'opt-4', text: 'Артерия, вена, бронх' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'В корне правого легкого наиболее высоко лежит главный бронх (БАВ), а в левом корне сверху располагается легочная артерия (АБВ).'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-anat-final-course',
      title: 'Итоговый зачетный тест по нормальной анатомии',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-anat-fc-1',
          text: 'Сколько сегментов выделяют в правом и левом легком человека?',
          type: 'single',
          options: [
            { id: 'opt-1', text: '10 в правом и 9–10 в левом' },
            { id: 'opt-2', text: '5 в правом и 5 в левом' },
            { id: 'opt-3', text: '12 в правом и 12 в левом' },
            { id: 'opt-4', text: '3 в правом и 2 в левом' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'В правом легком насчитывается 10 сегментов (3 в верхней доле, 2 в средней, 5 в нижней), в левом — 9-10 сегментов.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-anat-final-exam',
      title: 'Экзаменационный тест по анатомии человека',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-anat-fe-1',
          text: 'Какая структура соединяет левый желудочек сердца с восходящей аортой?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Аортальный клапан с полулунными заслонками' },
            { id: 'opt-2', text: 'Митральный двустворчатый клапан' },
            { id: 'opt-3', text: 'Трехстворчатый клапан' },
            { id: 'opt-4', text: 'Овальное окно' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Выносящий тракт левого желудочка открывается в восходящую аорту через аортальный клапан с 3 полулунными заслонками.'
        }
      ]
    }
  },

  // 5. ГИСТОЛОГИЯ (гиста / Гистология, цитология и эмбриология)
  {
    id: 'histo',
    slug: 'histology',
    title: 'Гистология, цитология и эмбриология',
    shortCode: 'ГИСТОЛОГИЯ',
    iconName: 'microscope',
    description: 'Микроструктура тканей, цитогенез, кроветворение, дифференцировка эпителиальных, соединительных, мышечных и нервных тканей человека.',
    academicDepartment: 'Кафедра гистологии, эмбриологии и цитологии',
    lectures: [
      {
        id: 'histo-l1',
        order: 1,
        title: 'Эпителиальные ткани и железистый эпителий',
        subtitle: 'Морфофункциональная классификация эпителиев, базальная мембрана и межклеточные контакты',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Гистология_Эпителии_Классификация.pdf',
          format: 'PDF',
          size: '2.1 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Морфологическая классификация эпителиев (однослойные: плоский, кубический, призматический, многорядный мерцательный; многослойные: ороговевающий, неороговевающий, переходный). Строение базальной мембраны (коллаген IV типа, ламинин, перлекан) и межклеточных контактов (десмосомы, плотные контакты, нексусы).',
          fullContent: `## Ключевые положения лекции:
1. Морфологические признаки эпителия: пласт клеток (эпителиоцитов), полярность (апикальный и базальный полюса), отсутствие собственных кровеносных сосудов, расположение на базальной мембране, высокая способность к регенерации.
2. Многорядный мерцательный эпителий дыхательных путей: реснитчатые, бокаловидные, вставочные (камбиальные), эндокринные клетки.
3. Переходный эпителий (уротелий): почечные лоханки, мочеточники, мочевой пузырь. Способность менять рядность при растяжении стенки органа.
4. Секреция желез: мерокриновый (эккриновый), апокриновый (молочные железы), голокриновый (сальные железы с полным разрушением клетки).`
        },
        quiz: {
          id: 'quiz-histo-l1',
          title: 'Тест: Эпителиальные ткани и типы секреции',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-hist-1',
              text: 'Какой тип секреции характерен для сальных желез кожи, при котором секреторная клетка полностью разрушается?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Голокриновый тип секреции' },
                { id: 'opt-2', text: 'Мерокриновый (эккриновый) тип' },
                { id: 'opt-3', text: 'Апокриновый тип' },
                { id: 'opt-4', text: 'Эндокринный тип' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'При голокриновом типе секреции клетка накапливает секрет и подвергается полному цитолизу, превращаясь в кожное сало.'
            },
            {
              id: 'q-hist-2',
              text: 'Какой коллаген формирует основу пластинки базальной мембраны (lamina densa)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Коллаген IV типа' },
                { id: 'opt-2', text: 'Коллаген I типа' },
                { id: 'opt-3', text: 'Коллаген II типа' },
                { id: 'opt-4', text: 'Коллаген III типа' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Базальная мембрана содержит сеть нефибриллярного коллагена IV типа, а также ламинин, нидоген и гепарансульфат-протеогликаны.'
            }
          ]
        }
      },
      {
        id: 'histo-l2',
        order: 2,
        title: 'Кроветворение (гемопоэз) и клетки костного мозга',
        subtitle: 'Стволовая кроветворная клетка (СКК), колониеобразующие единицы и эритропоэз',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Гистология_Гемопоэз_Костный_Мозг.pdf',
          format: 'PDF',
          size: '2.3 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Современная унитарная схема кроветворения по Черткову и Воробьеву. 6 классов клеток: плюрипотентная СКК, полустволовые коммитированные предшественники, унипотентные клетки, бласты, созревающие и зрелые форменные элементы.',
          fullContent: `## Стадии эритропоэза:
Проэритробласт -> Базофильный эритробласт -> Полихроматофильный эритробласт -> Оксифильный (нормобласт, экструзия ядра) -> Ретикулоцит (выход в синусоиды) -> Зрелый эритроцит.
Факторы регуляции: эритропоэтин (почки), тромбопоэтин (печень), Г-КСФ, ИЛ-3.`
        },
        quiz: {
          id: 'quiz-histo-l2',
          title: 'Тест: Гемопоэз и форменные элементы',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-hist-3',
              text: 'На какой стадии дифференцировки эритроидного ряда происходит выталкивание (экструзия) клеточного ядра?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Оксифильный нормобласт (нормоцит)' },
                { id: 'opt-2', text: 'Проэритробласт' },
                { id: 'opt-3', text: 'Базофильный эритробласт' },
                { id: 'opt-4', text: 'Ретикулоцит' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Оксифильный нормобласт теряет ядро путем экструзии, превращаясь в ретикулоцит, сохраняющий остатки рибосомальной сети.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'histo-exam-sec1',
        order: 1,
        title: 'Билет 1: Соединительные ткани и остеогенез',
        description: 'Рыхлая волокнистая соединительная ткань, фибробласты, макрофаги, пластинчатая костная ткань и остеоны.',
        material: {
          name: 'Экзамен_Гистология_Билет1_Кости.pdf',
          format: 'PDF',
          size: '1.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Морфология остеобластов, остеоцитов и остеокластов. Строение гаверсовой системы (остеона) компактного вещества кости.',
          fullContent: `Остеон: центральный гаверсов канал с сосудами и концентрические костные пластинки с лакунами остеоцитов.`
        },
        quiz: {
          id: 'quiz-histo-exam-1',
          title: 'Экзаменационный тест: Остеогенез и остеон',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-hist-ex-1',
              text: 'Какие клетки костной ткани происходят из моноцитарно-макрофагального ряда и осуществляют резорбцию костного матрикса?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Остеокласты' },
                { id: 'opt-2', text: 'Остеобласты' },
                { id: 'opt-3', text: 'Остеоциты' },
                { id: 'opt-4', text: 'Хондроциты' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Остеокласты — многоядерные гигантские клетки гематогенного макрофагального происхождения, секретирующие H+ и коллагеназу для растворения кости.'
            }
          ]
        }
      },
      {
        id: 'histo-exam-sec2',
        order: 2,
        title: 'Билет 2: Нервная ткань и синаптическая передача',
        description: 'Нейроны, нейроглия (астроциты, олигодендроциты, микроглия, эпендимоциты), миелиновые и безмиелиновые волокна.',
        material: {
          name: 'Экзамен_Гистология_Билет2_Нервная.pdf',
          format: 'PDF',
          size: '1.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Строение синапса: пресинаптическая мембрана, синаптическая щель, постсинаптическая плотность и медиаторные везикулы.',
          fullContent: `Функции глиоцитов:
- Астроциты: гематоэнцефалический барьер (ГЭБ), периваскулярные ножки.
- Олигодендроциты: миелинизация волокон в ЦНС.
- Шванновские клетки: миелинизация в ПНС.`
        },
        quiz: {
          id: 'quiz-histo-exam-2',
          title: 'Экзаменационный тест: Нейроглия и ГЭБ',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-hist-ex-2',
              text: 'Какие клетки нейроглии формируют периваскулярные концевые ножки вокруг церебральных капилляров, участвуя в образовании ГЭБ?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Протоплазматические и волокнистые астроциты' },
                { id: 'opt-2', text: 'Микроглиоциты' },
                { id: 'opt-3', text: 'Эпендимоциты' },
                { id: 'opt-4', text: 'Олигодендроглиоциты' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Астроциты охватывают базальную мембрану эндотелия капилляров ножками, индуцируя образование плотных контактов и поддерживая ГЭБ.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-histo-final-course',
      title: 'Итоговый зачетный тест по гистологии',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-hist-fc-1',
          text: 'Какие клетки рыхлой волокнистой соединительной ткани синтезируют иммуноглобулины (антитела)?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Плазматические клетки (плазмоциты)' },
            { id: 'opt-2', text: 'Фибробласты' },
            { id: 'opt-3', text: 'Тучные клетки (тканевые базофилы)' },
            { id: 'opt-4', text: 'Адипоциты' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Плазмоциты — конечный этап антигензависимой дифференцировки B-лимфоцитов, специализированные на гиперпродукции иммуноглобулинов.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-histo-final-exam',
      title: 'Экзаменационный тест по гистологии и цитологии',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-hist-fe-1',
          text: 'Какой эпителий выстилает слизистую оболочку трахеи и крупных бронхов человека?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Однослойный многорядный призматический реснитчатый (мерцательный) эпителий' },
            { id: 'opt-2', text: 'Многослойный плоский неороговевающий' },
            { id: 'opt-3', text: 'Однослойный плоский (мезотелий)' },
            { id: 'opt-4', text: 'Переходный эпителий' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Дыхательные пути выстланы однослойным многорядным мерцательным эпителием, реснички которого осуществляют мукоцилиарный клиренс.'
        }
      ]
    }
  },

  // 6. БЖД (Безопасность жизнедеятельности и медицина катастроф)
  {
    id: 'bzhd',
    slug: 'disaster-medicine',
    title: 'Безопасность жизнедеятельности и медицина катастроф',
    shortCode: 'БЖД',
    iconName: 'shield',
    description: 'Медицинская сортировка при массовых поступлениях (START), противохимическая и радиационная защита, алгоритмы СЛР в очагах ЧС.',
    academicDepartment: 'Кафедра мобилизационной подготовки здравоохранения и медицины катастроф',
    lectures: [
      {
        id: 'bzhd-l1',
        order: 1,
        title: 'Медицинская сортировка (триаж) и организация помощи при массовых поражениях',
        subtitle: 'Алгоритм START, сортировочные марки (красная, желтая, зеленая, черная) и двухэтапная система эвакуации',
        durationMinutes: 45,
        material: {
          name: 'Конспект_БЖД_Медицинская_Сортировка_Триаж.pdf',
          format: 'PDF',
          size: '2.0 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Принципы Пироговской сортировки раненых. Алгоритм START (Simple Triage and Rapid Treatment): оценка способности ходить, дыхания, перфузии (пульс на лучевой артерии / капиллярный ответ) и выполнения команд. Распределение по 4 сортировочным группам.',
          fullContent: `## Алгоритм START за 30 секунд на пострадавшего:
1. «Все, кто может ходить, идите ко мне» -> Зеленая группа (III - отсроченная помощь / легкопораженные).
2. Оценка дыхания:
   - Нет дыхания -> восстановить проходимость ВДП. Дыхания нет -> Черная группа (IV - агонирующие/биологическая смерть).
   - Дыхание > 30 в минуту -> Красная группа (I - неотложная эвакуация).
   - Дыхание < 30 в минуту -> перейти к оценке перфузии.
3. Оценка перфузии:
   - Капиллярный ответ > 2 сек или нет радиального пульса -> Красная группа.
   - Радиальный пульс есть, ответ < 2 сек -> перейти к оценке сознания.
4. Выполнение простых команд («Сожмите руку»):
   - Не выполняет -> Красная группа.
   - Выполняет -> Желтая группа (II - срочная помощь, эвакуация во вторую очередь).`
        },
        quiz: {
          id: 'quiz-bzhd-l1',
          title: 'Тест: Медицинская сортировка в очаге ЧС',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-bzhd-1',
              text: 'По алгоритму START у лежащего пострадавшего частота дыхания составляет 36 в минуту. К какой сортировочной марке он относится?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Красная марка (I группа — неотложная помощь)' },
                { id: 'opt-2', text: 'Желтая марка (II группа — срочная)' },
                { id: 'opt-3', text: 'Зеленая марка (III группа — легкопораженный)' },
                { id: 'opt-4', text: 'Черная марка' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Тахипноэ свыше 30 в минуту является абсолютным критерием отнесения пострадавшего к красной категории неотложной помощи.'
            },
            {
              id: 'q-bzhd-2',
              text: 'Какой основополагающий принцип заложил Н.И. Пирогов в основу военно-полевой медицинской помощи?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Медицинская сортировка раненых на передовых этапах' },
                { id: 'opt-2', text: 'Немедленная операция всех раненых в порядке живой очереди' },
                { id: 'opt-3', text: 'Эвакуация без оказания доврачебной помощи' },
                { id: 'opt-4', text: 'Отказ от гипсовых повязок' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Пирогов доказал, что «война — это травматическая эпидемия», и решающее значение имеет строгая медицинская сортировка.'
            }
          ]
        }
      },
      {
        id: 'bzhd-l2',
        order: 2,
        title: 'Токсикология АХОВ, антидотная терапия и радиационная безопасность',
        subtitle: 'Фосфорорганические вещества (ФОВ), хлор, синильная кислота: клиника интоксикации и антидоты',
        durationMinutes: 45,
        material: {
          name: 'Конспект_БЖД_АХОВ_Антидоты_Радиация.pdf',
          format: 'PDF',
          size: '2.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Поражения фосфорорганическими веществами (зарин, зоман, VX): блокада ацетилхолинэстеразы, миоз, бронхоспазм, судороги. Антидоты: М-холиноблокатор атропин + реактиваторы холинэстеразы (дипироксим, оксим). Первая помощь при ингаляции хлора и аммиака. Дозиметрия и профилактика йодидом калия при авариях на АЭС.',
          fullContent: `## Антидотные схемы при ЧС химического характера:
1. ФОС (Фосфорорганические соединения):
   - Патогенез: необратимое фосфорилирование АХЭ -> накопление ацетилхолина в синапсах -> холинергический криз.
   - Симптомы: миоз (зрачки «в точку»), бронхорея, саливация, брадикардия, фасцикуляции мышц, клонико-тонические судороги.
   - Антидот: Атропина сульфат 0.1% в/в до признаков переатропинизации (мидриаз, сухость во рту) + Дипироксим/Пралидоксим.
2. Цианиды (синильная кислота):
   - Блокада цитохромоксидазы (тканевая гипоксия).
   - Антидоты: Амилнитрит (ингаляционно), Натрия тиосульфат 30% (донатор серы для роданирования).
3. Радиационные аварии:
   - Радиойод (I-131) блокируется приемом Калия йодида (125 мг для взрослых) в первые 2 часа.`
        },
        quiz: {
          id: 'quiz-bzhd-l2',
          title: 'Тест: АХОВ, антидоты и радиационная защита',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-bzhd-3',
              text: 'Какой препарат является антидотом первой линии при интоксикации фосфорорганическими отравляющими веществами (ФОВ)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Атропина сульфат' },
                { id: 'opt-2', text: 'Унитиол' },
                { id: 'opt-3', text: 'Налоксон' },
                { id: 'opt-4', text: 'Флумазенил' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Атропин блокирует перевозбужденные М-холинорецепторы, устраняя бронхоспазм, гиперсаливацию и брадикардию.'
            },
            {
              id: 'q-bzhd-4',
              text: 'С какой целью применяется калия йодид населению в первые часы после аварии на радиационно опасном объекте (АЭС)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Блокада накопления радиоактивного йода-131 в щитовидной железе' },
                { id: 'opt-2', text: 'Нейтрализация гамма-излучения' },
                { id: 'opt-3', text: 'Ускорение выведения цезия-137' },
                { id: 'opt-4', text: 'Стимуляция лейкопоэза' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Калия йодид насыщает щитовидную железу стабильным йодом, предотвращая захват изотопов йода-131.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'bzhd-exam-sec1',
        order: 1,
        title: 'Билет 1: Сердечно-легочная реанимация (СЛР) по стандарту ERC',
        description: 'Алгоритм базовой реанимации у взрослых: компрессии грудной клетки, глубина 5–6 см, частота 100–120/мин, соотношение 30:2.',
        material: {
          name: 'Экзамен_БЖД_Билет1_СЛР.pdf',
          format: 'PDF',
          size: '1.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Порядок действий: безопасность -> проверка сознания -> вызов помощи -> проверка дыхания 10 сек -> 30 компрессий -> 2 вдоха -> подключение АНД (автоматического наружного дефибриллятора).',
          fullContent: `Критерии качества компрессий:
- Точка приложения: нижняя треть грудины.
- Глубина компрессии: 5–6 см (не более 6 см).
- Частота: 100–120 в 1 минуту.
- Полная декомпрессия грудной клетки между нажатиями.`
        },
        quiz: {
          id: 'quiz-bzhd-exam-1',
          title: 'Экзаменационный тест: Базовая реанимация (СЛР)',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-bzhd-ex-1',
              text: 'Каково стандартное соотношение компрессий грудной клетки к искусственным вдохам при СЛР у взрослого человека?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '30 компрессий : 2 вдоха' },
                { id: 'opt-2', text: '15 компрессий : 2 вдоха' },
                { id: 'opt-3', text: '5 компрессий : 1 вдох' },
                { id: 'opt-4', text: '50 компрессий : 5 вдохов' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Международный стандарт реанимации взрослых одним или двумя спасателями — 30 компрессий к 2 вдохам.'
            }
          ]
        }
      },
      {
        id: 'bzhd-exam-sec2',
        order: 2,
        title: 'Билет 2: Острая лучевая болезнь (ОЛБ) и противорадиационная защита',
        description: 'Формы ОЛБ в зависимости от дозы облучения (костномозговая, кишечная, токсемическая, церебральная), периоды течения.',
        material: {
          name: 'Экзамен_БЖД_Билет2_ОЛБ.pdf',
          format: 'PDF',
          size: '1.3 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Костномозговая форма развивается при дозах 1–10 Гр. Периоды: первичных реакций, скрытый (мнимого благополучия), разгара (агранулоцитоз, геморрагии, инфекции), исхода.',
          fullContent: `Формы ОЛБ:
- 1–10 Гр: Костномозговая форма.
- 10–20 Гр: Кишечная форма (некротический энтерит, обезвоживание).
- 20–50 Гр: Токсемическая (сосудистая) форма.
- Свыше 50 Гр: Церебральная (молниеносная) форма.`
        },
        quiz: {
          id: 'quiz-bzhd-exam-2',
          title: 'Экзаменационный тест: Формы ОЛБ',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-bzhd-ex-2',
              text: 'При воздействии какой дозы кратковременного общего гамма-нейтронного облучения развивается костномозговая форма ОЛБ?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '1 – 10 Гр' },
                { id: 'opt-2', text: '0.1 – 0.5 Гр' },
                { id: 'opt-3', text: '20 – 50 Гр' },
                { id: 'opt-4', text: '100 – 200 Гр' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Костномозговая форма развивается в диапазоне доз от 1 до 10 Гр, делится на 4 степени тяжести.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-bzhd-final-course',
      title: 'Итоговый зачетный тест по БЖД и медицине катастроф',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-bzhd-fc-1',
          text: 'Какова предельно допустимая продолжительность наложения кровоостанавливающего жгута на конечность в теплое время года?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Не более 1 часа' },
            { id: 'opt-2', text: 'До 3 часов' },
            { id: 'opt-3', text: 'Не более 15 минут' },
            { id: 'opt-4', text: 'До 6 часов' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'В теплое время года жгут накладывается максимум на 60 минут (зимой — до 30 минут) во избежание турникетного шока и некроза.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-bzhd-final-exam',
      title: 'Экзаменационный тест: Медицина катастроф',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-bzhd-fe-1',
          text: 'К какой группе санитарных потерь относят пострадавших с массивным продолжающимся артериальным кровотечением?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'I группа (красная) — неотложная медицинская помощь' },
            { id: 'opt-2', text: 'II группа (желтая)' },
            { id: 'opt-3', text: 'III группа (зеленая)' },
            { id: 'opt-4', text: 'IV группа (черная)' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Продолжающееся артериальное кровотечение представляет непосредственную угрозу жизни и требует немедленного гемостаза.'
        }
      ]
    }
  },

  // 7. ФИЗИОЛОГИЯ (физа / Нормальная физиология)
  {
    id: 'physio',
    slug: 'physio',
    title: 'Нормальная физиология',
    shortCode: 'ФИЗИОЛОГИЯ',
    iconName: 'heart-pulse',
    description: 'Фундаментальные механизмы жизнедеятельности здорового организма, физиология возбудимых тканей, регуляция сердечно-сосудистой и дыхательной систем.',
    academicDepartment: 'Кафедра нормальной физиологии',
    lectures: [
      {
        id: 'physio-l1',
        order: 1,
        title: 'Возбудимые ткани и биоэлектрогенез',
        subtitle: 'Потенциал покоя, потенциал действия, ионные каналы и законы раздражения',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Физиология_Возбудимые_Ткани.pdf',
          format: 'PDF',
          size: '1.9 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Детальный разбор мембранного потенциала покоя (роль K+ и Na+/K+-АТФазы), фаз потенциала действия (деполяризация, реполяризация, гиперполяризация), рефрактерности и законов проведения возбуждения по миелиновым и безмиелиновым волокнам.',
          fullContent: `## План лекции:
1. Понятие возбудимости и раздражимости. Параметры возбудимости: порог, реобаза, хронаксия.
2. Мембранный потенциал покоя (МПП). Формула Нернста и Гольдмана-Ходжкина-Каца.
3. Потенциал действия (ПД): фазы, ионные механизмы быстрых потенциал-зависимых Na+- и K+-каналов.
4. Изменения возбудимости во время ПД: абсолютная и относительная рефрактерность, экзальтация, субнормальность.
5. Законы проведения возбуждения по нервным волокнам (закон анатомической и физиологической целостности, закон изолированного проведения, закон двустороннего проведения).

### Ключевые формулы и величины:
- Потенциал покоя нейрона: от -70 до -90 мВ.
- Овершут (реверсия потенциала): +20 ... +30 мВ.
- Сальтаторное проведение: перехваты Ранвье обеспечивают скорость до 120 м/с (волокна группы А-альфа).`
        },
        quiz: {
          id: 'quiz-physio-l1',
          title: 'Тест: Возбудимые ткани и биоэлектрогенез',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-physio-1',
              text: 'Какой ионный механизм лежит в основе восходящей фазы (деполяризации) потенциала действия нейрона?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Лавинообразный вход ионов Na+ в клетку по электрохимическому градиенту' },
                { id: 'opt-2', text: 'Выход ионов K+ из клетки' },
                { id: 'opt-3', text: 'Активация Na+/K+-насоса в режиме максимальной мощности' },
                { id: 'opt-4', text: 'Вход ионов Cl- в цитоплазму' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Фаза деполяризации ПД обусловлена открытием быстрых потенциал-зависимых Na+-каналов и быстрым лавинообразным входящим током Na+ в клетку.'
            },
            {
              id: 'q-physio-2',
              text: 'Что характеризует период абсолютной рефрактерности возбудимой клетки?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Полная невозбудимость клетки к любым раздражителям сверхпороговой силы' },
                { id: 'opt-2', text: 'Возможность ответить на раздражение только сверхсильным стимулом' },
                { id: 'opt-3', text: 'Снижение порога раздражения (повышенная возбудимость)' },
                { id: 'opt-4', text: 'Равновесное состояние ионных каналов' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'В фазу абсолютной рефрактерности потенциал-зависимые натриевые каналы инактивированы, поэтому даже сверхпороговый стимул не способен вызвать новый ПД.'
            },
            {
              id: 'q-physio-3',
              text: 'Какие факторы обеспечивают высокую скорость проведения импульса по миелинизированным нервным волокнам? (Выберите все верные)',
              type: 'multiple',
              options: [
                { id: 'opt-1', text: 'Сальтаторный (скачкообразный) тип проведения от перехвата к перехвату' },
                { id: 'opt-2', text: 'Высокая концентрация потенциал-зависимых Na+-каналов в области перехватов Ранвье' },
                { id: 'opt-3', text: 'Высокое электрическое сопротивление миелиновой оболочки (изолятор)' },
                { id: 'opt-4', text: 'Непрерывное деполяризование каждого микрометра мембраны' }
              ],
              correctOptionIds: ['opt-1', 'opt-2', 'opt-3'],
              explanation: 'Миелин служит превосходным диэлектриком, а плотность Na-каналов в перехватах Ранвье в сотни раз выше, чем в межузловых сегментах, что обеспечивает быстрое сальтаторное проведение.'
            }
          ]
        }
      },
      {
        id: 'physio-l2',
        order: 2,
        title: 'Физиология сердца: автоматизм и проводящая система',
        subtitle: 'Пейсмекерные клетки СА-узла, фазы медленной диастолической деполяризации и ЭКГ',
        durationMinutes: 50,
        material: {
          name: 'Конспект_Физиология_Сердца.pdf',
          format: 'PDF',
          size: '2.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Электрофизиология миокарда: отличия истинных пейсмекеров (СА-узел) от рабочих кардиомиоцитов. Ионные токи If (funny-токи), T- и L-типы кальциевых каналов. Проведение импульса через АВ-узел, физиологическая задержка и элементы зубцов ЭКГ.',
          fullContent: `## Ключевые разделы:
1. Автоматизм сердца: градиент автоматизма (Гаскелл). СА-узел -> АВ-узел -> пучок Гиса -> волокна Пуркинье.
2. Ионный механизм пейсмекерного потенциала: медленная диастолическая деполяризация (МДД), роль funny-каналов (HCN), кальциевых токов ICa,T и ICa,L.
3. Потенциал действия сократительного миокарда: фаза 0 (быстрый натриевый ток), фаза 1 (быстрая начальная реполяризация), фаза 2 (плато, ICa,L), фаза 3 (быстрая конечная реполяризация), фаза 4 (покой).
4. Атриовентрикулярная задержка (0.04-0.08 с): физиологическое значение для последовательного сокращения предсердий и желудочков.`
        },
        quiz: {
          id: 'quiz-physio-l2',
          title: 'Тест: Физиология сердца и автоматизм',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-physio-4',
              text: 'Какой ионный ток играет решающую роль в развитии медленной диастолической деполяризации (МДД) в пейсмекерах синусового узла?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Ток If (funny-ток катионов Na+ через HCN-каналы)' },
                { id: 'opt-2', text: 'Быстрый входящий ток Na+ через потенциал-зависимые каналы Nav1.5' },
                { id: 'opt-3', text: 'Мощный выходящий ток хлора' },
                { id: 'opt-4', text: 'Ток фосфатных ионов' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'В пейсмекерных клетках СА-узла запуск МДД обусловлен открытием HCN-каналов при гиперполяризации мембраны и током If.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'physio-exam-sec1',
        order: 1,
        title: 'Билет 1: Общая физиология возбудимых структур и нервной системы',
        description: 'Вопросы мембранных потенциалов, механизмов синаптической передачи, торможения в ЦНС (Сеченовское, возвратное, пресинаптическое).',
        material: {
          name: 'Экзамен_Физиология_Билет1_Возбудимость.pdf',
          format: 'PDF',
          size: '1.8 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Экзаменационный билет по общей физиологии. Включает разбор опытов Гальвани, Маттеуччи, формулы Нернста и видов центрального торможения.',
          fullContent: `Вопрос 1. Доказательства существования мембранного потенциала покоя.
Вопрос 2. Механизмы синаптического торможения: постсинаптическое (ГАМК, глицин) и пресинаптическое.
Вопрос 3. Роль клеток Реншоу в возвратном торможении мотонейронов спинного мозга.`
        },
        quiz: {
          id: 'quiz-physio-exam-1',
          title: 'Экзаменационный тест: Возбудимые структуры',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-physio-ex-1',
              text: 'Какой медиатор является основным тормозным нейротрансмиттером в спинном мозге и стволе мозга человека?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Глицин' },
                { id: 'opt-2', text: 'Глутамат' },
                { id: 'opt-3', text: 'Норадреналин' },
                { id: 'opt-4', text: 'Серотонин' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'В спинном мозге ключевой тормозной медиатор вставочных нейронов (включая клетки Реншоу) — глицин.'
            }
          ]
        }
      },
      {
        id: 'physio-exam-sec2',
        order: 2,
        title: 'Билет 2: Физиология висцеральных систем (ССС, дыхание, пищеварение, почки)',
        description: 'Регуляция артериального давления, барорецепторы каротидного синуса, внешнее дыхание, клубочковая фильтрация и поворотная противоточная система петли Генле.',
        material: {
          name: 'Интерактивный_Конспект_Гипертензия_Роббинс.html',
          format: 'HTML',
          size: '3.4 МБ',
          url: '/materials/hypertension_notes.html',
          summary: 'Интерактивный конспект по патологической физиологии и анатомии сердечно-сосудистой системы и регуляции артериального давления по руководству Robbins с микро- и макропрепаратами.',
          fullContent: `Раздел 1. Скорость клубочковой фильтрации (СКФ) и фильтрационное давление.
Раздел 2. Барорефлекс: регуляция тонуса сосудов через блуждающий и синусный нерв Циона-Людвига.
Раздел 3. Газообмен в легких: кривая диссоциации оксигемоглобина, эффект Бора.`
        },
        quiz: {
          id: 'quiz-physio-exam-2',
          title: 'Экзаменационный тест: Висцеральные системы',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-physio-ex-2',
              text: 'Как изменяется сродство гемоглобина к кислороду при снижении pH (закислении крови) и повышении температуры (эффект Бора)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Снижается (кривая диссоциации сдвигается вправо, облегчая отдачу O2 тканям)' },
                { id: 'opt-2', text: 'Резко повышается, препятствуя отдаче кислорода' },
                { id: 'opt-3', text: 'Остается строго неизменным' },
                { id: 'opt-4', text: 'Гемоглобин необратимо разрушается' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Эффект Бора: накопление CO2, H+ и повышение температуры в работающих мышцах снижают сродство Hb к O2, способствуя оксигенации тканей.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-physio-final-course',
      title: 'Итоговый зачетный тест по всему лекционному курсу нормальной физиологии',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-physio-fc-1',
          text: 'Какой гормон вырабатывается клетками юкстагломерулярного аппарата (ЮГА) почек в ответ на снижение давления в приносящей артериоле?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Ренин' },
            { id: 'opt-2', text: 'Альдостерон' },
            { id: 'opt-3', text: 'Вазопрессин (АДГ)' },
            { id: 'opt-4', text: 'Эритропоэтин' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Юкстагломерулярные клетки синтезируют фермент ренин, расщепляющий ангиотензиноген в ангиотензин I.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-physio-final-exam',
      title: 'Государственный экзаменационный тест по курсу физиологии',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-physio-fe-1',
          text: 'Какое физиологическое значение имеет физиологическая задержка возбуждения в атриовентрикулярном (АВ) узле?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Обеспечивает завершение систолы предсердий до начала сокращения желудочков' },
            { id: 'opt-2', text: 'Позволяет желудочкам сокращаться одновременно с предсердиями' },
            { id: 'opt-3', text: 'Предотвращает наполнение желудочков кровью' },
            { id: 'opt-4', text: 'Увеличивает частоту сердечных сокращений в 2 раза' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Задержка импульса в АВ-узле (0.04-0.08 с) дает предсердиям время полностью перекачать кровь в желудочки до начала их систолы.'
        }
      ]
    }
  },

  // 8. БИОХИМИЯ (бх / Биологическая химия)
  {
    id: 'biochem',
    slug: 'biochemistry',
    title: 'Биологическая химия (Биохимия)',
    shortCode: 'БИОХИМИЯ',
    iconName: 'pill',
    description: 'Энзимология, биоэнергетика, цикл трикарбоновых кислот (ЦТК), окислительное фосфорилирование, метаболизм липидов, углеводов и белков.',
    academicDepartment: 'Кафедра биологической химии',
    lectures: [
      {
        id: 'biochem-l1',
        order: 1,
        title: 'Биологическое окисление и окислительное фосфорилирование',
        subtitle: 'Комплексы дыхательной цепи митохондрий (I-IV), протонный градиент и синтез АТФ',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Биохимия_Дыхательная_Цепь_АТФ.pdf',
          format: 'PDF',
          size: '2.1 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Хемиосмотическая теория Митчелла. Комплексы I (NADH-дегидрогеназа), II (сукцинатдегидрогеназа), III (цитохром bc1), IV (цитохромоксидаза). Комплекс V (АТФ-синтаза F0F1). Разобщители (2,4-динитрофенол, термогенин) и ингибиторы (ротенон, антимицин А, цианиды).',
          fullContent: `## Ключевые аспекты лекции:
1. Хемиосмотическая теория: перенос электронов по дыхательной цепи сопряжен с выкачиванием протонов H+ из матрикса в межмембранное пространство, создавая электрохимический потенциал (дельта-мю-H+).
2. АТФ-синтаза: роторный механизм синтеза АТФ из АДФ и неорганического фосфата под действием протонного тока через F0-канал.
3. Ингибиторы дыхательной цепи:
   - Комплекс I: ротенон, барбитураты.
   - Комплекс III: антимицин А.
   - Комплекс IV: цианид калия (KCN), угарный газ (CO), азид натрия.
4. Разобщители: разобщают окисление и фосфорилирование, энергия рассеивается в виде тепла (термогенез бурого жира).`
        },
        quiz: {
          id: 'quiz-biochem-l1',
          title: 'Тест: Биологическое окисление и АТФ-синтаза',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-bc-1',
              text: 'Какой комплекс дыхательной цепи митохондрий ингибируется цианидами и угарным газом?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Комплекс IV (цитохромоксидаза / цитохром a+a3)' },
                { id: 'opt-2', text: 'Комплекс I (NADH-дегидрогеназа)' },
                { id: 'opt-3', text: 'Комплекс II (сукцинатдегидрогеназа)' },
                { id: 'opt-4', text: 'Комплекс V (АТФ-синтаза)' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Цианиды и CO связываются с железом гема цитохрома a3 в комплексе IV, блокируя восстановление O2 до воды.'
            },
            {
              id: 'q-bc-2',
              text: 'Какой белок бурой жировой ткани является естественным разобщителем окисления и фосфорилирования у новорожденных?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Термогенин (UCP-1)' },
                { id: 'opt-2', text: 'Миоглобин' },
                { id: 'opt-3', text: 'Альбумин' },
                { id: 'opt-4', text: 'Ферритин' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Термогенин (разобщающий белок UCP-1) возвращает протоны в матрикс в обход АТФ-синтазы, выделяя тепло для терморегуляции.'
            }
          ]
        }
      },
      {
        id: 'biochem-l2',
        order: 2,
        title: 'Углеводный обмен: гликолиз, глюконеогенез и гормональная регуляция',
        subtitle: 'Инсулин, глюкагон, адреналин: каскады фосфорилирования и гликогенолиз',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Биохимия_Углеводы_Гликолиз.pdf',
          format: 'PDF',
          size: '2.3 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Аэробный и анаэробный гликолиз, ключевые регуляторные ферменты (гексокиназа, фосфофруктокиназа-1, пируваткиназа). Глюконеогенез в печени, цикл Кори, синтез и распад гликогена. Механизм действия инсулина и контринсулярных гормонов.',
          fullContent: `## Регуляторные этапы гликолиза:
1. Гексокиназа / Глюкокиназа: Глюкоза -> Глюкозо-6-фосфат.
2. Фосфофруктокиназа-1 (ПФК-1): главный регуляторный фермент. Активатор — фруктозо-2,6-бисфосфат.
3. Пируваткиназа: ФЕП -> Пируват.
Субстратное фосфорилирование: фосфоглицераткиназа и пируваткиназа дают чистый выход 2 молекул АТФ в анаэробных условиях.`
        },
        quiz: {
          id: 'quiz-biochem-l2',
          title: 'Тест: Гликолиз и регуляция углеводного обмена',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-bc-3',
              text: 'Какой метаболит является самым мощным аллостерическим активатором ключевого фермента гликолиза — фосфофруктокиназы-1 (ПФК-1)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Фруктозо-2,6-бисфосфат' },
                { id: 'opt-2', text: 'Ацетил-КоА' },
                { id: 'opt-3', text: 'Цитрат' },
                { id: 'opt-4', text: 'АТФ' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Фруктозо-2,6-бисфосфат, образующийся под действием ПФК-2, снимает ингибирование АТФ и мощно активирует гликолиз.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'biochem-exam-sec1',
        order: 1,
        title: 'Билет 1: Липидный обмен и атерогенез',
        description: 'Липопротеины плазмы (ХМ, ЛПОНП, ЛПНП, ЛПВП), синтез холестерина, ГМГ-КоА-редуктаза и статины.',
        material: {
          name: 'Экзамен_Биохимия_Билет1_Липиды.pdf',
          format: 'PDF',
          size: '1.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Классификация гиперлипидемий по Фредриксону, бета-окисление жирных кислот, кетогенез при сахарном диабете.',
          fullContent: `Атерогенные фракции: ЛПНП (апоВ-100), ЛПОНП.
Антиатерогенная фракция: ЛПВП (апоА-1), транспортирует избыток холестерина из тканей в печень для утилизации в желчные кислоты.`
        },
        quiz: {
          id: 'quiz-biochem-exam-1',
          title: 'Экзаменационный тест: Липиды и липопротеины',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-bc-ex-1',
              text: 'Какой ключевой регуляторный фермент биосинтеза холестерина ингибируется лекарственными препаратами группы статинов?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'ГМГ-КоА-редуктаза (3-гидрокси-3-метилглутарил-КоА-редуктаза)' },
                { id: 'opt-2', text: 'Лецитинхолестеринацилтрансфераза (ЛХАТ)' },
                { id: 'opt-3', text: 'Липопротеинлипаза' },
                { id: 'opt-4', text: 'Панкреатическая липаза' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Статины (аторвастатин, розувастатин) конкурентно ингибируют ГМГ-КоА-редуктазу, снижая эндогенный синтез холестерина в печени.'
            }
          ]
        }
      },
      {
        id: 'biochem-exam-sec2',
        order: 2,
        title: 'Билет 2: Азотистый обмен, цикл мочевины и энзимопатии',
        description: 'Дезаминирование и трансаминирование аминокислот (АЛТ, АСТ), обезвреживание аммиака в орнитиновом цикле.',
        material: {
          name: 'Экзамен_Биохимия_Билет2_Аминокислоты.pdf',
          format: 'PDF',
          size: '1.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Орнитиновый цикл мочевины Кребса-Гензелейта в митохондриях и цитозоле гепатоцитов. Клиническое значение гипераммониемий.',
          fullContent: `Стадии синтеза мочевины:
1. Карбамоилфосфатсинтетаза-1 (митохондрии): NH3 + CO2 + 2 АТФ -> Карбамоилфосфат.
2. Орнитинкарбамоилтрансфераза: -> Цитруллин.
3. Аргининосукцинатсинтетаза -> Аргининосукцинат -> Аргинин + Фумарат -> Мочевина + Орнитин.`
        },
        quiz: {
          id: 'quiz-biochem-exam-2',
          title: 'Экзаменационный тест: Обмен аминокислот',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-bc-ex-2',
              text: 'Какой кофермент необходим для протекания реакций трансаминирования аминокислот ферментами АЛТ и АСТ?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Пиридоксальфосфат (ПФ, активная форма витамина B6)' },
                { id: 'opt-2', text: 'Тиаминдифосфат (витамин B1)' },
                { id: 'opt-3', text: 'Тетрагидрофолат (витамин B9)' },
                { id: 'opt-4', text: 'Коэнзим A' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Аминотрансферазы содержат ковалентно связанный пиридоксальфосфат (производное витамина B6), служащий временным акцептором аминогруппы.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-biochem-final-course',
      title: 'Итоговый зачетный тест по биологической химии',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-bc-fc-1',
          text: 'Сколько молекул АТФ образуется в цикле трикарбоновых кислот (ЦТК) путем субстратного фосфорилирования на 1 оборот?',
          type: 'single',
          options: [
            { id: 'opt-1', text: '1 молекула (в реакции сукцинил-КоА-синтетазы через ГТФ)' },
            { id: 'opt-2', text: '12 молекул' },
            { id: 'opt-3', text: '38 молекул' },
            { id: 'opt-4', text: '0 молекул' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Субстратное фосфорилирование в ЦТК происходит исключительно на этапе превращения сукцинил-КоА в сукцинат с синтезом 1 молекулы ГТФ (эквивалентной АТФ).'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-biochem-final-exam',
      title: 'Экзаменационный тест по биохимии',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-bc-fe-1',
          text: 'Какое заболевание развивается при врожденном дефиците фермента фенилаланингидроксилазы?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Фенилкетонурия (ФКУ)' },
            { id: 'opt-2', text: 'Алкаптонурия' },
            { id: 'opt-3', text: 'Альбинизм' },
            { id: 'opt-4', text: 'Подагра' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Дефицит фенилаланин-4-гидроксилазы нарушает превращение фенилаланина в тирозин, приводя к накоплению токсичных фенилпирувата и фениллактата (ФКУ).'
        }
      ]
    }
  },

  // 9. МИКРОБИОЛОГИЯ (микра / Микробиология, вирусология, иммунология)
  {
    id: 'microbio',
    slug: 'microbiology',
    title: 'Микробиология, вирусология, иммунология',
    shortCode: 'МИКРОБИОЛОГИЯ',
    iconName: 'virus',
    description: 'Морфология и физиология микроорганизмов, антибиотикорезистентность, клеточный и гуморальный иммунитет, вакцинопрофилактика и возбудители инфекций.',
    academicDepartment: 'Кафедра микробиологии, вирусологии и иммунологии',
    lectures: [
      {
        id: 'microbio-l1',
        order: 1,
        title: 'Строение бактериальной клетки и антибиотики',
        subtitle: 'Грамположительные и грамотрицательные бактерии, пептидогликан, бета-лактамы и резистентность',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Микробиология_Строение_Бактерий.pdf',
          format: 'PDF',
          size: '2.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Морфология клеточной стенки прокариот. Отличия Gram+ (многослойный муреин, тейхоевые кислоты) от Gram- (тонкий пептидогликан, внешняя мембрана, липополисахарид ЛПС/эндотоксин). Мишени антибактериальных препаратов: бета-лактамы (пенициллины, цефалоспорины), аминогликозиды, макролиды, фторхинолоны.',
          fullContent: `## Ключевые положения лекции:
1. Окраска по Граму: кристаллический фиолетовый -> йод -> обесцвечивание спиртом -> фуксин. Грамположительные окрашиваются в сине-фиолетовый, грамотрицательные — в розово-красный.
2. Эндотоксин (липополисахарид ЛПС грамотрицательных): липид А (токсический центр) + коровый олигосахарид + О-антиген. Вызывает эндотоксиновый шок и лихорадку (выброс ИЛ-1, ФНО-альфа).
3. Механизмы резистентности: продукция бета-лактамаз (включая БЛРС и карбапенемазы), модификация мишени (PBP2a у MRSA), эффлюксные помпы, непроницаемость поринов.`
        },
        quiz: {
          id: 'quiz-microbio-l1',
          title: 'Тест: Бактерии и механизмы антибиотикорезистентности',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-mb-1',
              text: 'Какой компонент наружной мембраны грамотрицательных бактерий ответственен за развитие эндотоксического шока?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Липид А липополисахарида (ЛПС)' },
                { id: 'opt-2', text: 'Тейхоевая кислота' },
                { id: 'opt-3', text: 'Жгутиковый H-антиген' },
                { id: 'opt-4', text: 'Капсульный полисахарид' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Липид А является высокотоксичной якорной частью молекулы ЛПС, активирующей TLR4-рецепторы макрофагов с лавинообразным выбросом цитокинов.'
            },
            {
              id: 'q-mb-2',
              text: 'Какая генетическая модификация лежит в основе устойчивости метициллин-резистентного золотистого стафилококка (MRSA)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Приобретение гена mecA, кодирующего измененный пенициллинсвязывающий белок PBP2a' },
                { id: 'opt-2', text: 'Мутация в рибосомальной субъединице 30S' },
                { id: 'opt-3', text: 'Сверхпродукция ДНК-гиразы' },
                { id: 'opt-4', text: 'Утрата капсулы' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Ген mecA кодирует дополнительный белок PBP2a, обладающий чрезвычайно низким сродством ко всем бета-лактамным антибиотикам.'
            }
          ]
        }
      },
      {
        id: 'microbio-l2',
        order: 2,
        title: 'Иммунный ответ: антигенпрезентация и субпопуляции T- и B-лимфоцитов',
        subtitle: 'MHC I и II классов, CD4+ T-хелперы (Th1, Th2, Th17), цитотоксические CD8+ T-клетки и антителообразование',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Микробиология_Иммунология_Т_лимфоциты.pdf',
          format: 'PDF',
          size: '2.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Процессинг и презентация эндогенных антигенов на молекулах MHC I (распознаются CD8+ ЦТЛ) и экзогенных антигенов на MHC II (распознаются CD4+ Th). Механизмы цитотоксичности (перфорин-гранзимовый путь, Fas-FasL апоптоз).',
          fullContent: `## Архитектура иммунного ответа:
1. Молекулы главного комплекса гистосовместимости (ГКГС / MHC / HLA):
   - MHC I класса: на всех ядросодержащих клетках организма. Презентируют эндогенные вирусные и опухолевые пептиды для CD8+ T-киллеров.
   - MHC II класса: на профессиональных АПК (дендритные клетки, макрофаги, B-лимфоциты). Презентируют экзогенные бактериальные антигены для CD4+ T-хелперов.
2. Классы иммуноглобулинов:
   - IgM: пентамер, маркер первичного острого иммунного ответа.
   - IgG: основной мономер сыворотки крови, проникает через плаценту.
   - IgA: секреторный димер со сцепляющим секреторным компонентом (защита слизистых).
   - IgE: связывается с Fc-рецепторами тучных клеток (аллергия I типа и антигельминтный иммунитет).`
        },
        quiz: {
          id: 'quiz-microbio-l2',
          title: 'Тест: Иммунология и классы антител',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-mb-3',
              text: 'Какой единственный класс иммуноглобулинов способен проходить через плацентарный барьер от матери к плоду?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Иммуноглобулин G (IgG)' },
                { id: 'opt-2', text: 'Иммуноглобулин M (IgM)' },
                { id: 'opt-3', text: 'Иммуноглобулин A (IgA)' },
                { id: 'opt-4', text: 'Иммуноглобулин E (IgE)' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Благодаря связыванию с неонатальным FcRn-рецептором синцитиотрофобласта плаценты только IgG транспортируется к плоду, обеспечивая пассивный врожденный иммунитет новорожденного.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'microbio-exam-sec1',
        order: 1,
        title: 'Билет 1: Возбудители опасных бактериальных инфекций',
        description: 'Дифтерия, столбняк, ботулизм, сибирская язва, туберкулез: токсины, диагностика и специфическая профилактика.',
        material: {
          name: 'Экзамен_Микробиология_Билет1_Особо_Опасные.pdf',
          format: 'PDF',
          size: '1.6 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Corynebacterium diphtheriae: дифтерийный гистотоксин (АДФ-рибозилирование фактора элонгации EF-2). Clostridium tetani: тетаноспазмин (блокада выделения глицина и ГАМК). Clostridium botulinum: ботулотоксин (блокада выброса ацетилхолина).',
          fullContent: `Специфическая профилактика:
- Анатоксины: дифтерийный, столбнячный (в составе вакцин АКДС, АДС-М).
- Противодифтерийная и противостолбнячная антитоксические сыворотки (лечение по методу Безредки).`
        },
        quiz: {
          id: 'quiz-microbio-exam-1',
          title: 'Экзаменационный тест: Бактериальные токсины',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-mb-ex-1',
              text: 'Каков механизм действия дифтерийного экзотоксина на эукариотическую клетку?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'АДФ-рибозилирование фактора элонгации трансляции EF-2 с необратимой остановкой биосинтеза белка' },
                { id: 'opt-2', text: 'Блокада синаптических везикул ацетилхолина' },
                { id: 'opt-3', text: 'Разрушение мембран путем образования пор' },
                { id: 'opt-4', text: 'Активация аденилатциклазы' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Фрагмент А дифтерийного токсина переносит АДФ-рибозу с НАД+ на дифтамамид фактора EF-2, полностью прекращая синтез белка в миокарде и нервной ткани.'
            }
          ]
        }
      },
      {
        id: 'microbio-exam-sec2',
        order: 2,
        title: 'Билет 2: Клиническая вирусология (ВИЧ, гепатиты, грипп)',
        description: 'Строение вириона ВИЧ, обратная транскриптаза, маркеры вирусных гепатитов B и C (HBsAg, HBeAg, anti-HCV), антигенный дрейф и шифт вируса гриппа.',
        material: {
          name: 'Экзамен_Микробиология_Билет2_Вирусы.pdf',
          format: 'PDF',
          size: '1.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Жизненный цикл ретровирусов. Антиретровирусная терапия (ВААРТ): ингибиторы обратной транскриптазы, интегразы и протеазы ВИЧ.',
          fullContent: `Маркеры гепатита B:
- HBsAg: поверхностный антиген, маркер острой или хронической инфекции.
- HBeAg: маркер активной репликации вируса.
- Anti-HBs: антитела иммунитета после вакцинации или выздоровления.`
        },
        quiz: {
          id: 'quiz-microbio-exam-2',
          title: 'Экзаменационный тест: Вирусные гепатиты и ВИЧ',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-mb-ex-2',
              text: 'Наличие какого антигена в сыворотке крови является главным скрининговым маркером инфицирования вирусом гепатита B (HBV)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'HBsAg (поверхностный австралийский антиген)' },
                { id: 'opt-2', text: 'HBeAg' },
                { id: 'opt-3', text: 'HBcAg' },
                { id: 'opt-4', text: 'p24' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'HBsAg — поверхностный антиген оболочки HBV, появляющийся в крови еще в инкубационном периоде.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-microbio-final-course',
      title: 'Итоговый зачетный тест по микробиологии и вирусологии',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-mb-fc-1',
          text: 'Какой феномен объясняет возникновение глобальных пандемий гриппа А каждые 10–15 лет?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Антигенный шифт (ресортировка фрагментов РНК между вирусами человека и птиц/свиней)' },
            { id: 'opt-2', text: 'Антигенный дрейф (точечные точечные мутации)' },
            { id: 'opt-3', text: 'Переход в споровую форму' },
            { id: 'opt-4', text: 'Приобретение плазмиды резистентности' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Антигенный шифт (shift) — скачкообразная смена генов гемагглютинина и нейраминидазы в результате генетической реассортации сегментов генома.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-microbio-final-exam',
      title: 'Экзаменационный тест по микробиологии',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-mb-fe-1',
          text: 'Какие клетки иммунной системы являются селективной мишенью для проникновения вируса иммунодефицита человека (ВИЧ)?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'CD4+ T-лимфоциты хелперы и макрофаги' },
            { id: 'opt-2', text: 'CD8+ цитотоксические T-лимфоциты' },
            { id: 'opt-3', text: 'Нейтрофилы' },
            { id: 'opt-4', text: 'Эритроциты' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Гликопротеин gp120 оболочки ВИЧ связывается с молекулой CD4 и ко-рецепторами CCR5/CXCR4 на T-хелперах и моноцитах/макрофагах.'
        }
      ]
    }
  },

  // 10. ОПХ (Топографическая анатомия и оперативная хирургия)
  {
    id: 'opkh',
    slug: 'operative-surgery',
    title: 'Оперативная хирургия и топографическая анатомия (ОПХ)',
    shortCode: 'ОПХ',
    iconName: 'scissors',
    description: 'Послойная топография областей, фасциальные футляры, топография пахового канала, герниология, хирургический инструментарий и техника швов.',
    academicDepartment: 'Кафедра оперативной хирургии и топографической анатомии',
    lectures: [
      {
        id: 'opkh-l1',
        order: 1,
        title: 'Топография передней брюшной стенки, пахового канала и герниология',
        subtitle: 'Слои передней брюшной стенки, стенки и кольца пахового канала, косые и прямые паховые грыжи, методы пластики',
        durationMinutes: 45,
        material: {
          name: 'Конспект_ОПХ_Передняя_Брюшная_Стенка_Грыжи.pdf',
          format: 'PDF',
          size: '2.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Послойное строение переднебоковой стенки живота. Стенки пахового канала: передняя (апоневроз наружной косой мышцы), задняя (поперечная фасция), верхняя (свободные края внутренней косой и поперечной мышц), нижняя (паховая связка). Различия косых и прямых паховых грыж. Способы герниопластики (Бассини, Мартынов, Жирар, Лихтенштейн с сетчатым эндопротезом).',
          fullContent: `## Топография пахового канала (canalis inguinalis):
Длина канала у взрослых 4–5 см, расположен над медиальной половиной паховой связки.
1. 4 стенки пахового канала:
   - Передняя: апоневроз m. obliquus externus abdominis.
   - Задняя: fascia transversalis.
   - Верхняя: нависающие нижние края m. obliquus internus et m. transversus abdominis.
   - Нижняя: ligamentum inguinale (пупартова связка).
2. 2 кольца пахового канала:
   - Глубокое паховое кольцо (anulus inguinalis profundus): углубление в поперечной фасции латеральнее a. et v. epigastrica inferior.
   - Поверхностное паховое кольцо (anulus inguinalis superficialis): щель в апоневрозе наружной косой мышцы между crus mediale et laterale.
3. Дифференциальная диагностика паховых грыж:
   - Косая паховая грыжа: проходит через глубокое кольцо, весь канал и поверхностное кольцо в мошонку (в составе семенного канатика).
   - Прямая паховая грыжа: выпячивается через медиальную паховую ямку (треугольник Гессельбаха) сразу в поверхностное кольцо (вне канатика).`
        },
        quiz: {
          id: 'quiz-opkh-l1',
          title: 'Тест: Топография пахового канала и герниология',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-opx-1',
              text: 'Какая анатомическая структура образует переднюю стенку пахового канала на всем его протяжении?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Апоневроз наружной косой мышцы живота' },
                { id: 'opt-2', text: 'Поперечная фасция живота' },
                { id: 'opt-3', text: 'Паховая связка' },
                { id: 'opt-4', text: 'Внутренняя косая мышца живота' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Передняя стенка пахового канала образована апоневрозом наружной косой мышцы живота (в медиальной части подкрепляется волокнами внутренней косой).'
            },
            {
              id: 'q-opx-2',
              text: 'Какое топографо-анатомическое соотношение с нижними надчревными сосудами (vasa epigastrica inferiora) имеет грыжевой мешок косой паховой грыжи?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Грыжевой мешок расположен латеральнее нижних надчревных сосудов' },
                { id: 'opt-2', text: 'Грыжевой мешок расположен строго медиальнее сосудов' },
                { id: 'opt-3', text: 'Сосуды проходят прямо внутри грыжевого мешка' },
                { id: 'opt-4', text: 'Анатомической связи нет' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Косая грыжа выходит через латеральную паховую ямку, которая лежит кнаружи (латеральнее) от vasa epigastrica inferiora.'
            }
          ]
        }
      },
      {
        id: 'opkh-l2',
        order: 2,
        title: 'Хирургический инструментарий, шовный материал и техника швов',
        subtitle: 'Классификация инструментов, правила рассечения и сшивания тканей, узловой шов и сосудистый шов Карреля',
        durationMinutes: 45,
        material: {
          name: 'Конспект_ОПХ_Инструменты_Швы.pdf',
          format: 'PDF',
          size: '2.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Общехирургический инструментарий (для разъединения тканей, фиксации, гемостаза, соединения). Правила удержания скальпеля (позиция смычка, столового ножа, писчего пера). Шовные материалы: рассасывающиеся (кетгут, викрил, ПГА, монокрил) и нерассасывающиеся (шелк, капрон, полипропилен/пролен). Кишечные швы: Альберта, Шмидена, Ламбера, Пирогова.',
          fullContent: `## Хирургическая техника:
1. Классификация гемостатических зажимов: зажим Кохера (с зубчиком на конце), зажим Бильрота (с насечками без зубчиков), зажим типа «Москит» (тонкий атравматичный).
2. Кишечный шов:
   - Требования: герметичность, асептичность, прочность, гемостатичность, сохранение просвета органа.
   - Шов Ламбера: серозно-мышечный без прокола слизистой (асептический шов).
   - Шов Альберта: двухрядный кишечный шов (внутренний сквозной + наружный шов Ламбера).
   - Шов Шмидена: непрерывный вворачивающий сквозной шов захлесткой через все слои стенки кишки.
3. Сосудистый шов Карреля: непрерывный обвивной шов атравматической нерассасывающейся нитью (пролен 5-0 - 7-0) с предварительным наложением 3 фиксирующих П-образных швов-держалок.`
        },
        quiz: {
          id: 'quiz-opkh-l2',
          title: 'Тест: Хирургический инструмент и кишечные швы',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-opx-3',
              text: 'Какой кишечный шов является узловым серозно-мышечным швом, не проникающим в просвет полого органа (асептический шов)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Шов Ламбера' },
                { id: 'opt-2', text: 'Шов Шмидена' },
                { id: 'opt-3', text: 'Шов Жели' },
                { id: 'opt-4', text: 'Шов Матешука' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Шов Ламбера прокалывает только серозную и мышечную оболочки, выворачивая серозу внутрь для быстрого слипания краев без риска инфицирования нити.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'opkh-exam-sec1',
        order: 1,
        title: 'Билет 1: Топография шеи, фасции по Шевкуненко и трахеостомия',
        description: '5 фасций шеи по В.Н. Шевкуненко, треугольники шеи, сосудисто-нервный пучок медиального треугольника, верхняя и нижняя трахеостомия.',
        material: {
          name: 'Экзамен_ОПХ_Билет1_Шея.pdf',
          format: 'PDF',
          size: '1.6 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Фасции шеи: 1 - поверхностная, 2 - поверхностный листок собственной, 3 - глубокий листок собственной (лопаточно-ключичный апоневроз), 4 - внутришейная (висцеральный и париетальный листки), 5 - предпозвоночная. Техника трахеостомии.',
          fullContent: `Границы треугольников шеи:
- Сонный треугольник: заднее брюшко m. digastricus, m. sternocleidomastoideus, верхнее брюшко m. omohyoideus.
- Содержимое: a. carotis communis, v. jugularis interna, n. vagus.`
        },
        quiz: {
          id: 'quiz-opkh-exam-1',
          title: 'Экзаменационный тест: Топография шеи и трахеостомия',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-opx-ex-1',
              text: 'Какое анатомическое образование ориентировочно служит границей между верхней и нижней трахеостомией?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Перешеек щитовидной железы (isthmus glandulae thyroideae)' },
                { id: 'opt-2', text: 'Подъязычная кость' },
                { id: 'opt-3', text: 'Яремная вырезка грудины' },
                { id: 'opt-4', text: 'Перстневидный хрящ' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'При верхней трахеостомии кольца трахеи рассекают выше перешейка щитовидной железы, при нижней — ниже перешейка.'
            }
          ]
        }
      },
      {
        id: 'opkh-exam-sec2',
        order: 2,
        title: 'Билет 2: Топография конечностей, фасциальные ложа и доступы к артериям',
        description: 'Бедренный канал (lacuna vasorum), подколенная ямка, локтевая ямка, проекционные линии плечевой и бедренной артерий.',
        material: {
          name: 'Экзамен_ОПХ_Билет2_Конечности.pdf',
          format: 'PDF',
          size: '1.5 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Бедренный треугольник Скарпы. Стенки бедренного канала при образовании бедренной грыжи. Проекционная линия бедренной артерии по Кену.',
          fullContent: `Бедренный канал образуется только при выходе грыжи:
- Наружная стенка: бедренная вена.
- Внутренняя стенка: lig. lacunare (Джимбернатова связка).
- Передняя стенка: lig. inguinale.
- Задняя стенка: lig. pectineale (Куперова связка).`
        },
        quiz: {
          id: 'quiz-opkh-exam-2',
          title: 'Экзаменационный тест: Топография конечностей',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-opx-ex-2',
              text: 'Что образует латеральную (наружную) стенку бедренного кольца (внутреннего отверстия бедренного канала)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Бедренная вена (vena femoralis)' },
                { id: 'opt-2', text: 'Бедренная артерия' },
                { id: 'opt-3', text: 'Паховая связка' },
                { id: 'opt-4', text: 'Лакунарная связка' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'С латеральной стороны бедренное кольцо ограничено влагалищем бедренной вены, с медиальной — лакунарной связкой.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-opkh-final-course',
      title: 'Итоговый зачетный тест по курсу оперативной хирургии и ОПХ',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-opx-fc-1',
          text: 'Какой тип пластики пахового канала по Лихтенштейну относится к ненатяжным методикам герниопластики?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Пластика задней стенки пахового канала полипропиленовым сетчатым эндопротезом без натяжения собственных тканей' },
            { id: 'opt-2', text: 'Подшивание апоневроза наружной косой мышцы дубликатурой по Мартынову' },
            { id: 'opt-3', text: 'Подшивание мышц к паховой связке по Бассини' },
            { id: 'opt-4', text: 'Сужение глубокого кольца швами Кимбаровского' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Операция Лихтенштейна — золотой стандарт «tension-free» герниопластики, укрепляющий заднюю стенку канала полипропиленовой сеткой.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-opkh-final-exam',
      title: 'Экзаменационный тест по оперативной хирургии и топографической анатомии',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-opx-fe-1',
          text: 'Какое нервное образование огибает шейку малоберцовой кости и наиболее часто повреждается при переломах в этой зоне, вызывая свисание стопы («петушиную походку»)?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Общий малоберцовый нерв (nervus fibularis / peroneus communis)' },
            { id: 'opt-2', text: 'Большеберцовый нерв (nervus tibialis)' },
            { id: 'opt-3', text: 'Бедренный нерв' },
            { id: 'opt-4', text: 'Запирательный нерв' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'N. peroneus communis спирально огибает collum fibulae непосредственно под фасцией, что делает его уязвимым при переломах шейки малоберцовой кости.'
        }
      ]
    }
  },

  // 11. ГИГИЕНА (Общая гигиена и экология человека)
  {
    id: 'hygiene',
    slug: 'hygiene',
    title: 'Общая гигиена и экология человека',
    shortCode: 'ГИГИЕНА',
    iconName: 'activity',
    description: 'Санитарно-гигиенический режим ЛПУ, классы чистоты операционных, нормирование питьевой воды, нутрициология, радиационная и профессиональная гигиена.',
    academicDepartment: 'Кафедра общей гигиены',
    lectures: [
      {
        id: 'hygiene-l1',
        order: 1,
        title: 'Санитарно-гигиенический режим ЛПУ и профилактика ИСМП',
        subtitle: 'Классы чистоты помещений (А, Б, В, Г), микроклимат операционных, вентиляция и обращение с медотходами',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Гигиена_ЛПУ_ИСМП_Отходы.pdf',
          format: 'PDF',
          size: '2.1 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Санитарные правила и нормы (СанПиН). Классификация помещений стационаров по классам чистоты: Особо чистые (класс А — операционные, родильные залы, палаты реанимации), Чистые (класс Б), Условно чистые (класс В), Грязные (класс Г). Системы приточно-вытяжной вентиляции с ламинарным потоком. Классификация медицинских отходов классов А, Б, В, Г, Д.',
          fullContent: `## Требования СанПиН к ЛПУ:
1. Классы чистоты помещений стационаров:
   - Класс А (особо чистые): Операционные блоки, палаты интенсивной терапии, родовые залы. Кратность воздухообмена не менее 10, ламинарный поток, допустимое ОМЧ (общее микробное число) до работы не более 200 КОЕ/м3, Staphylococcus aureus — 0.
   - Класс Б (чистые): Процедурные, перевязочные, манипуляционные.
   - Класс В (условно чистые): Палаты отделений, кабинеты врачей.
   - Класс Г (грязные): Санузлы, комнаты сбора белья и отходов.
2. Классификация медицинских отходов:
   - Класс А (белые пакеты): Эпидемиологически безопасные (канцелярия, остатки пищи незаразных отделений).
   - Класс Б (желтые пакеты/контейнеры): Эпидемиологически опасные (инструменты, перевязочный материал, контаминированный кровью).
   - Класс В (красные пакеты): Чрезвычайно эпидемиологически опасные (отходы инфекционных отделений, туберкулезных стационаров).
   - Класс Г (черные маркировки): Токсикологически опасные (просроченные лекарства, ртутьсодержащие приборы, цитостатики).
   - Класс Д: Радиоактивные отходы.`
        },
        quiz: {
          id: 'quiz-hygiene-l1',
          title: 'Тест: Санитарный режим ЛПУ и медицинские отходы',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-hyg-1',
              text: 'В пакеты какого цвета упаковываются эпидемиологически опасные медицинские отходы класса Б (контаминированные биологическими жидкостями)?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Желтый цвет' },
                { id: 'opt-2', text: 'Белый цвет' },
                { id: 'opt-3', text: 'Красный цвет' },
                { id: 'opt-4', text: 'Черный цвет' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'По СанПиН медицинские отходы класса Б собираются в желтые герметичные мешки или твердые непрокалываемые контейнеры с желтой маркировкой.'
            },
            {
              id: 'q-hyg-2',
              text: 'К какому классу чистоты относятся операционные залы и палаты реанимации стационара?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Класс А (особо чистые помещения)' },
                { id: 'opt-2', text: 'Класс Б (чистые)' },
                { id: 'opt-3', text: 'Класс В (условно чистые)' },
                { id: 'opt-4', text: 'Класс Г' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Операционные и палаты реанимации относятся к классу А с максимальными требованиями к стерильности воздуха и микроклимату.'
            }
          ]
        }
      },
      {
        id: 'hygiene-l2',
        order: 2,
        title: 'Гигиеническая оценка качества питьевой воды и нутритивного статуса',
        subtitle: 'Органолептические, токсикологические и эпидемиологические критерии СанПиН, суточный энергобаланс',
        durationMinutes: 45,
        material: {
          name: 'Конспект_Гигиена_Вода_Питание_СанПиН.pdf',
          format: 'PDF',
          size: '2.0 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Показатели доброкачественности питьевой воды: органолептические (запах, привкус не более 2 баллов, мутность, цветность), химические (ПДК фтора, железа, нитратов), эпидемиологические (ОМЧ до 50 КОЕ/мл, отсутствие термотолерантных колиформных бактерий). Основы рационального питания: суточная калорийность, баланс белков, жиров и углеводов (1:1:4).',
          fullContent: `## Нормативы качества питьевой воды:
1. Эпидемиологическая безопасность:
   - Общее микробное число (ОМЧ): не более 50 колоний в 1 мл при 37 °C.
   - Общие колиформные бактерии: отсутствие в 100 мл.
2. Токсикологическая безвредность:
   - Фтор: 0.7–1.5 мг/л (при дефиците — кариес, при избытке выше 1.5 мг/л — флюороз зубной эмали и костей).
   - Нитраты: не более 45 мг/л (у грудных детей избыток вызывает водно-нитратную метгемоглобинемию).
   - Железо: не более 0.3 мг/л.
3. Нутритивный статус:
   - Соотношение Б:Ж:У в рационе взрослого человека = 1 : 1.2 : 4 (или 1:1:4).
   - Доля белков животного происхождения — не менее 50–55%.`
        },
        quiz: {
          id: 'quiz-hygiene-l2',
          title: 'Тест: Гигиена воды и основы питания',
          passingScorePercent: 75,
          questions: [
            {
              id: 'q-hyg-3',
              text: 'Какое эндемическое поражение эмали зубов и скелета развивается при длительном употреблении питьевой воды с содержанием фтора выше 1.5–2.0 мг/л?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Эндемический флюороз' },
                { id: 'opt-2', text: 'Множественный кариес' },
                { id: 'opt-3', text: 'Эндемический зоб' },
                { id: 'opt-4', text: 'Рахит' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'Избыток фтора в воде (>1.5 мг/л) вызывает флюороз зубов с появлением пятнистости и деструкции эмали, а также деформацию костей.'
            }
          ]
        }
      }
    ],
    examSections: [
      {
        id: 'hyg-exam-sec1',
        order: 1,
        title: 'Билет 1: Гигиена труда медицинских работников и радиационная безопасность',
        description: 'Вредные производственные факторы в медицине: ионизирующее излучение в рентгенкабинетах, контакт с цитостатиками, биологический фактор ИСМП.',
        material: {
          name: 'Экзамен_Гигиена_Билет1_Труд_Врача.pdf',
          format: 'PDF',
          size: '1.4 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Классы условий труда (оптимальные, допустимые, вредные, опасные). Защита персонала рентгенологических отделений: защита расстоянием, временем, экранированием (свинцовые фартуки, воротники, передвижные ширмы).',
          fullContent: `Основные принципы радиационной безопасности (НРБ-99/2009):
- Нормирование (пределы доз: персонал группы А — 20 мЗв/год).
- Обоснование (польза должна превышать риск).
- Оптимизация (поддержание доз на возможно низком уровне).`
        },
        quiz: {
          id: 'quiz-hyg-exam-1',
          title: 'Экзаменационный тест: Радиационная гигиена персонала',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-hyg-ex-1',
              text: 'Каков основной предел эффективной дозы техногенного облучения для персонала группы А (врачи-рентгенологи) по нормам радиационной безопасности?',
              type: 'single',
              options: [
                { id: 'opt-1', text: '20 мЗв в год в среднем за любые последовательные 5 лет (не более 50 мЗв в отдельный год)' },
                { id: 'opt-2', text: '1 мЗв в год' },
                { id: 'opt-3', text: '200 мЗв в год' },
                { id: 'opt-4', text: '500 мЗв в год' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'По НРБ-99/2009 предел дозы для персонала группы А составляет 20 мЗв/год, а для населения — 1 мЗв/год.'
            }
          ]
        }
      },
      {
        id: 'hyg-exam-sec2',
        order: 2,
        title: 'Билет 2: Гигиеническое нормирование факторов окружающей среды',
        description: 'Понятия ПДК, ПДУ, методы токсикологического эксперимента (острая, подострая, хроническая токсичность, LD50).',
        material: {
          name: 'Экзамен_Гигиена_Билет2_Нормирование.pdf',
          format: 'PDF',
          size: '1.2 МБ',
          url: '/materials/OD_palpation_mechnikov.pdf',
          summary: 'Принципы гигиенического нормирования: опережение, безвредность, дифференциация, пороговость действия факторов.',
          fullContent: `Этапы гигиенического нормирования веществ:
1. Определение физико-химических свойств.
2. Расчет ориентировочных безопасных уровней воздействия (ОБУВ).
3. Токсикологический эксперимент на лабораторных животных (установление порога вредного действия Lim ch).
4. Обоснование коэффициента запаса и утверждение ПДК.`
        },
        quiz: {
          id: 'quiz-hyg-exam-2',
          title: 'Экзаменационный тест: Гигиеническое нормирование',
          passingScorePercent: 80,
          questions: [
            {
              id: 'q-hyg-ex-2',
              text: 'Что представляет собой предельно допустимая концентрация (ПДК) вредного вещества в воздухе рабочей зоны?',
              type: 'single',
              options: [
                { id: 'opt-1', text: 'Концентрация, которая при ежедневной работе в течение всего стажа не вызывает заболеваний или отклонений в состоянии здоровья' },
                { id: 'opt-2', text: 'Минимальная доза, вызывающая гибель 50% подопытных животных' },
                { id: 'opt-3', text: 'Концентрация, вызывающая легкое обратимое раздражение слизистых оболочек' },
                { id: 'opt-4', text: 'Абсолютно нулевое содержание вещества в атмосфере' }
              ],
              correctOptionIds: ['opt-1'],
              explanation: 'ПДК — максимальная концентрация, гарантирующая отсутствие профпатологий и отдаленных последствий у работника и его потомства.'
            }
          ]
        }
      }
    ],
    finalCourseQuiz: {
      id: 'quiz-hygiene-final-course',
      title: 'Итоговый зачетный тест по общей гигиене',
      passingScorePercent: 75,
      questions: [
        {
          id: 'q-hyg-fc-1',
          text: 'Каково физиологически оптимальное соотношение белков, жиров и углеводов в сбалансированном суточном рационе питания здорового взрослого человека?',
          type: 'single',
          options: [
            { id: 'opt-1', text: '1 : 1 : 4 (или 1 : 1.2 : 4)' },
            { id: 'opt-2', text: '3 : 2 : 1' },
            { id: 'opt-3', text: '1 : 4 : 1' },
            { id: 'opt-4', text: '2 : 2 : 2' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'Классическая формула сбалансированного питания по Покровскому предусматривает соотношение белков, жиров и углеводов как 1 : 1 : 4 по массе.'
        }
      ]
    },
    finalExamQuiz: {
      id: 'quiz-hygiene-final-exam',
      title: 'Экзаменационный тест по курсу общей гигиены',
      passingScorePercent: 80,
      questions: [
        {
          id: 'q-hyg-fe-1',
          text: 'Какая максимальная величина общей микробной обсемененности (ОМЧ) допускается в воздухе операционных залов (класс чистоты А) до начала хирургической операции?',
          type: 'single',
          options: [
            { id: 'opt-1', text: 'Не более 200 КОЕ в 1 м3 воздуха (при полном отсутствии S. aureus)' },
            { id: 'opt-2', text: 'Не более 1000 КОЕ/м3' },
            { id: 'opt-3', text: 'Не более 5000 КОЕ/м3' },
            { id: 'opt-4', text: 'Микробное число не нормируется' }
          ],
          correctOptionIds: ['opt-1'],
          explanation: 'По СанПиН до начала работы в операционной ОМЧ не должно превышать 200 КОЕ/м3, а золотистый стафилококк и плесневые грибы должны полностью отсутствовать.'
        }
      ]
    }
  }
];

export const initialAccounts: UserProfile[] = [
  {
    id: 'user-alex',
    name: 'Алексей Смирнов',
    email: 'a.smirnov@student.med.ru',
    avatarUrl: '',
    university: 'СЗГМУ им. И.И. Мечникова',
    faculty: 'Лечебное дело',
    course: 2,
    group: 'Группа 214',
    subscriptionTier: 'free',
    paymentHistory: [],
    unlockedLectures: [
      'chem-l1',
      'english-l1',
      'biology-l1',
      'anatomy-l1',
      'histo-l1',
      'bzhd-l1',
      'physio-l1',
      'biochem-l1',
      'microbio-l1',
      'opkh-l1',
      'hygiene-l1'
    ],
    viewedNotes: ['physio-l1', 'chem-l1'],
    completedQuizzes: {
      'quiz-physio-l1': {
        quizId: 'quiz-physio-l1',
        score: 3,
        maxScore: 3,
        percentage: 100,
        passed: true,
        selectedAnswers: {
          'q-physio-1': ['opt-1'],
          'q-physio-2': ['opt-1'],
          'q-physio-3': ['opt-1', 'opt-2', 'opt-3']
        },
        timestamp: '2026-10-15T10:30:00Z'
      }
    },
    strictLocking: false,
    notifications: [
      {
        id: 'notif-1',
        title: 'Добро пожаловать в MedLectures! Вам открыты первые лекции по всем 11 предметам.',
        date: 'Сегодня, 10:00',
        isRead: false
      },
      {
        id: 'notif-2',
        title: 'Открыт доступ к оформлению подписки MedLectures Pro для полного доступа ко всем билетам.',
        date: 'Сегодня, 10:15',
        isRead: false
      }
    ]
  },
  {
    id: 'user-kate',
    name: 'Екатерина Васильева',
    email: 'e.vasilieva@student.med.ru',
    avatarUrl: '',
    university: 'ПСПбГМУ им. акад. И.П. Павлова',
    faculty: 'Педиатрический факультет',
    course: 3,
    group: 'Группа 302',
    subscriptionTier: 'premium',
    subscriptionPlan: 'year',
    subscriptionExpiresAt: '2027-08-31T23:59:59Z',
    paymentHistory: [
      {
        id: 'pay-kate-2026',
        planId: 'year',
        planTitle: 'Тариф Pro «Учебный год»',
        amount: 1790,
        currency: 'RUB',
        method: 'tpay',
        timestamp: '2026-09-01T12:00:00Z',
        status: 'succeeded',
        receiptUrl: '#'
      }
    ],
    unlockedLectures: [
      'chem-l1', 'chem-l2',
      'english-l1', 'english-l2',
      'biology-l1', 'biology-l2',
      'anatomy-l1', 'anatomy-l2',
      'histo-l1', 'histo-l2',
      'bzhd-l1', 'bzhd-l2',
      'physio-l1', 'physio-l2',
      'biochem-l1', 'biochem-l2',
      'microbio-l1', 'microbio-l2',
      'opkh-l1', 'opkh-l2',
      'hygiene-l1', 'hygiene-l2'
    ],
    viewedNotes: ['physio-l1', 'chem-l1', 'biochem-l1'],
    completedQuizzes: {
      'quiz-physio-l1': {
        quizId: 'quiz-physio-l1',
        score: 3,
        maxScore: 3,
        percentage: 100,
        passed: true,
        selectedAnswers: {
          'q-physio-1': ['opt-1'],
          'q-physio-2': ['opt-1'],
          'q-physio-3': ['opt-1', 'opt-2', 'opt-3']
        },
        timestamp: '2026-10-18T14:20:00Z'
      },
      'quiz-biochem-l1': {
        quizId: 'quiz-biochem-l1',
        score: 2,
        maxScore: 2,
        percentage: 100,
        passed: true,
        selectedAnswers: {
          'q-bc-1': ['opt-1'],
          'q-bc-2': ['opt-1']
        },
        timestamp: '2026-10-19T11:45:00Z'
      }
    },
    strictLocking: false,
    notifications: [
      {
        id: 'notif-kate-1',
        title: 'Подписка MedLectures Pro активна до 31 августа 2027 г. Доступны все функции.',
        date: '01 сентября, 12:00',
        isRead: true
      }
    ]
  },
  {
    id: 'user-dmitry',
    name: 'Дмитрий Орлов',
    email: 'd.orlov@student.med.ru',
    avatarUrl: '',
    university: 'Первый МГМУ им. И.М. Сеченова',
    faculty: 'Стоматологический факультет',
    course: 1,
    group: 'Группа 108',
    subscriptionTier: 'free',
    paymentHistory: [],
    unlockedLectures: [
      'chem-l1',
      'anatomy-l1',
      'biology-l1'
    ],
    viewedNotes: ['anatomy-l1'],
    completedQuizzes: {},
    strictLocking: false,
    notifications: [
      {
        id: 'notif-d-1',
        title: 'Добро пожаловать на портал! Доступна оплата подписки Pro в личном кабинете.',
        date: 'Вчера, 18:00',
        isRead: false
      }
    ]
  }
];

export const initialProfile: UserProfile = initialAccounts[0];
