import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, FileText, CreditCard, Lock, Download, Building2 } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  initialTab?: 'terms' | 'privacy' | 'refund';
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, initialTab = 'terms', onClose }) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy' | 'refund'>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Правовая информация"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-card w-full max-w-xl md:max-w-2xl lg:max-w-3xl shadow-float max-h-[88vh] flex flex-col border border-neutral-200">
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-neutral-100 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0">
              <ShieldCheck className="w-5 h-5 text-orange" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-med text-lg sm:text-xl font-bold text-dark leading-tight">
                Правовая информация
              </h2>
              <p className="font-mono-med text-[11px] text-neutral-600 uppercase tracking-wider mt-0.5 truncate">
                Официальные документы MedLectures · ИНН: 780535095202
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-11 h-11 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-700 hover:text-dark transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs - Segmented Pill Control (Clean, single-line, zero horizontal scroll) */}
        <div className="px-3 sm:px-6 pt-3 pb-2.5 shrink-0 border-b border-neutral-100 bg-neutral-50/50">
          <div className="p-1 bg-neutral-200/70 rounded-xl grid grid-cols-3 gap-1 border border-neutral-200/60">
            <button
              type="button"
              onClick={() => setActiveTab('terms')}
              className={`py-2 px-1 text-xs sm:text-[13px] font-semibold transition-all rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] ${
                activeTab === 'terms'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>Оферта</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('privacy')}
              className={`py-2 px-1 text-xs sm:text-[13px] font-semibold transition-all rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] ${
                activeTab === 'privacy'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">152-ФЗ Конфиденциальность</span>
              <span className="sm:hidden">152-ФЗ</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('refund')}
              className={`py-2 px-1 text-xs sm:text-[13px] font-semibold transition-all rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] ${
                activeTab === 'refund'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span>Возврат</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto text-xs sm:text-sm text-neutral-700 leading-relaxed space-y-4">
          
          {/* TAB 1: Публичная оферта */}
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                <div>
                  <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                    Публичная оферта на оказание образовательно-информационных услуг
                  </h3>
                  <p className="text-[11px] text-neutral-600 font-mono-med">
                    Редакция от 23 ноября 2026 года · Вступает в силу с момента опубликования
                  </p>
                </div>
                <a
                  href="/materials/public_offer_medlectures.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med font-medium transition-colors shrink-0 shadow-xs cursor-pointer"
                  title="Скачать PDF-документ оферты"
                >
                  <Download className="w-3.5 h-3.5 text-orange" />
                  <span>Скачать PDF</span>
                </a>
              </div>

              {/* Преамбула с ФИО и ИНН */}
              <div className="p-3.5 bg-orange/5 border border-orange/20 rounded-card space-y-1.5 text-xs text-neutral-700">
                <p>
                  Изложенный ниже текст условий является публичным предложением (публичной офертой) <strong>Самозанятого Абасова Магамеда Мамедалиевича</strong> (ИНН: <strong>780535095202</strong>, далее — «<strong>Исполнитель</strong>») заключить Договор о реализации дистанционных образовательных, информационных и методических услуг (далее — «<strong>Договор</strong>») в соответствии с п. 2 ст. 437 Гражданского кодекса Российской Федерации.
                </p>
                <p className="text-neutral-500 text-[11px]">
                  Договор считается заключенным и приобретает юридическую силу с момента совершения Заказчиком оплаты вознаграждения на Сайте Исполнителя, что означает полный и безоговорочный акцепт всех условий оферты. Настоящая редакция действует бессрочно до принятия новой редакции. Изменения условий публикуются на Сайте.
                </p>
              </div>

              <h4 className="font-bold text-dark pt-2">I. Термины и определения</h4>
              <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs">
                <li><strong>Исполнитель</strong> — плательщик налога на профессиональный доход (НПД) Самозанятый Абасов Магамед Мамедалиевич, ИНН 780535095202.</li>
                <li><strong>Заказчик</strong> — физическое лицо, осуществившее акцепт настоящей оферты путем оплаты выбранного тарифного плана на Сайте.</li>
                <li><strong>Сайт Исполнителя</strong> — интернет-ресурс MedLectures, расположенный в сети Интернет по адресу <code>https://medlectures.ru</code>.</li>
                <li><strong>Услуги</strong> — предоставление доступа к интерактивным медицинским тестам, клиническим конспектам, билетам к экзаменам и методическим материалам для самоподготовки по 11 медицинским дисциплинам.</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">II. Предмет Договора</h4>
              <p>
                2.1. Предметом Договора, заключаемого Заказчиком путем акцепта настоящей Оферты через совершение оплаты, является реализация Исполнителем Заказчику образовательно-информационных услуг дистанционного доступа к учебным материалам платформы MedLectures (Химия, Английский язык, Биология, Анатомия, Гистология, БЖД, Нормальная физиология, Биохимия, Микробиология, Оперативная хирургия, Гигиена).
              </p>
              <p>
                2.2. Срок предоставления доступа определяется выбранным тарифом: «Семестр» — 4 месяца, «Учебный год» — 10 месяцев, «Бессрочный доступ» — на весь период функционирования сайта medlectures.ru.
              </p>

              <h4 className="font-bold text-dark pt-2">III. Заключение Договора и порядок расчетов</h4>
              <p>
                3.1. Заказчик считается присоединившимся к условиям настоящей Оферты, а Договор заключенным — с момента поступления оплаты на счет Исполнителя.
              </p>
              <p>
                3.2. Оплата производится безналичным расчетом в рублях РФ с использованием Системы быстрых платежей (СБП), банковских карт МИР, Visa, Mastercard любых российских банков или сервисов T-Pay / SberPay.
              </p>
              <p>
                3.3. Доступ к учебным материалам предоставляется Заказчику в личном кабинете на Сайте сразу после подтверждения факта оплаты платежным шлюзом. Чек самозанятого из приложения «Мой налог» (в соответствии с Федеральным законом № 422-ФЗ) направляется на email, указанный при оплате.
              </p>

              <h4 className="font-bold text-dark pt-2">IV. Интеллектуальная собственность</h4>
              <p>
                4.1. Все результаты интеллектуальной деятельности, представленные на Сайте (конспекты, тестовые банки вопросов, иллюстрации, клинические разборы), являются объектами авторских прав и охраняются в соответствии с законодательством РФ.
              </p>
              <p>
                4.2. Доступ предоставляется исключительно для личного некоммерческого изучения. Запрещается копирование, тиражирование, перепродажа или распространение контента без письменного согласия Исполнителя.
              </p>

              <h4 className="font-bold text-dark pt-2">V. Сведения об Исполнителе и контакты</h4>
              <div className="bg-neutral-50 rounded-card p-4 sm:p-5 border border-neutral-200/90 space-y-3 text-xs font-mono-med">
                <div className="flex items-center gap-2 text-dark font-sans font-bold text-sm">
                  <Building2 className="w-4 h-4 text-orange" />
                  <span>Реквизиты поставщика услуг:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-neutral-700">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-600 block uppercase">Исполнитель:</span>
                    <strong className="text-dark font-sans font-semibold text-xs sm:text-sm">Самозанятый Абасов Магамед Мамедалиевич</strong>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-600 block uppercase">ИНН:</span>
                    <strong className="font-mono text-sm sm:text-base font-bold text-orange-dark">780535095202</strong>
                  </div>

                  <div className="sm:col-span-2 space-y-0.5">
                    <span className="text-[10px] text-neutral-600 block uppercase">Адрес места нахождения:</span>
                    <span className="text-neutral-800">198515, г. Санкт-Петербург, Калининский р-н, ул. Васенко, д. 12</span>
                  </div>

                  <div className="sm:col-span-2 space-y-0.5">
                    <span className="text-[10px] text-neutral-600 block uppercase">Банковские реквизиты:</span>
                    <span className="text-neutral-700">Предоставляются по запросу на email: support@medlectures.ru</span>
                  </div>

                  <div className="sm:col-span-2 pt-2 border-t border-neutral-200/70 flex flex-wrap gap-x-6 gap-y-1.5 text-[11px]">
                    <div>
                      <span className="text-neutral-600">Служба поддержки: </span>
                      <a href="mailto:support@medlectures.ru" className="text-orange-dark font-medium hover:underline">
                        support@medlectures.ru
                      </a>
                    </div>
                    <div>
                      <span className="text-neutral-600">Телефон: </span>
                      <a href="tel:+79219002488" className="text-orange-dark font-medium hover:underline">
                        +7 (921) 900-24-88
                      </a>
                    </div>
                    <div>
                      <span className="text-neutral-600">Режим работы: </span>
                      <span className="text-neutral-700">Ежедневно 10:00–20:00 МСК</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Политика конфиденциальности */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                  Политика обработки персональных данных (ФЗ № 152-ФЗ РФ)
                </h3>
                <p className="text-[11px] text-neutral-600 font-mono-med mt-0.5">
                  Редакция от 23 ноября 2026 года · Оператор: Самозанятый Абасов М. М. (ИНН 780535095202)
                </p>
              </div>

              <div className="p-3 bg-neutral-50 rounded-card border border-neutral-200 text-xs text-neutral-600">
                Настоящая Политика определяет порядок обработки и меры по обеспечению безопасности персональных данных, предпринимаемые <strong>Самозанятым Абасовым Магамедом Мамедалиевичем</strong> в соответствии с требованиями Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных».
              </div>

              <h4 className="font-bold text-dark pt-2">1. Категории обрабатываемых данных</h4>
              <p>
                Платформа MedLectures обрабатывает следующие минимально необходимые данные пользователей:
              </p>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li>Имя и фамилия студента;</li>
                <li>Адрес электронной почты (e-mail) для входа в аккаунт и направления чеков самозанятого из приложения «Мой налог» (422-ФЗ);</li>
                <li>Наименование медицинского университета, факультета и курса обучения;</li>
                <li>История прохождения контрольных тестов и академический прогресс;</li>
                <li>Технические обезличенные данные (файлы cookie, IP-адрес для поддержания сессии).</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">2. Цели обработки персональных данных</h4>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li>Предоставление доступа к учебным материалам и сохранение результатов тестирования;</li>
                <li>Идентификация студента при входе в личный кабинет;</li>
                <li>Исполнение требований законодательства РФ о налоге на профессиональный доход и направление чеков самозанятого (422-ФЗ).</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">3. Безопасность и хранение данных (152-ФЗ)</h4>
              <p>
                3.1. Передача данных осуществляется по защищенному протоколу HTTPS с шифрованием TLS 1.3.
              </p>
              <p>
                3.2. Персональные данные граждан РФ обрабатываются и хранятся на серверах, расположенных на территории Российской Федерации (ООО «Таймвеб.Клауд», г. Санкт-Петербург, домен medlectures.ru, РФ) в строгом соответствии со статьей 18 Федерального закона № 152-ФЗ «О персональных данных».
              </p>
              <p>
                3.3. Данные банковских карт не сохраняются и не обрабатываются сайтом — они вводятся напрямую в защищенной форме сертифицированного банка-эквайера.
              </p>
              <p>
                3.4. Пользователь вправе в любой момент отозвать согласие на обработку персональных данных, направив запрос на email: <a href="mailto:support@medlectures.ru" className="text-orange-dark underline font-medium">support@medlectures.ru</a>.
              </p>
            </div>
          )}

          {/* TAB 3: Оплата и возврат */}
          {activeTab === 'refund' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                  Условия оплаты, безопасность платежей и правила возврата средств
                </h3>
                <p className="text-[11px] text-neutral-600 font-mono-med mt-0.5">
                  Редакция от 23 ноября 2026 года · Соответствие 422-ФЗ и ст. 32 Закона РФ «О защите прав потребителей»
                </p>
              </div>

              <div className="p-3.5 bg-neutral-50 rounded-card border border-neutral-200/80 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-dark">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>Безопасность онлайн-платежей</span>
                </div>
                <p className="text-xs text-neutral-600">
                  Услуга оплаты через интернет осуществляется в соответствии с правилами платежных систем МИР, Visa, Mastercard и Системы быстрых платежей (СБП) на принципах конфиденциальности и безопасности совершения платежа по защищенному TLS 1.3 каналу.
                </p>
              </div>

              <h4 className="font-bold text-dark pt-2">1. Сведения о получателе платежей</h4>
              <p>
                Получатель денежных средств: <strong>Самозанятый Абасов Магамед Мамедалиевич</strong> (ИНН: <strong>780535095202</strong>, г. Санкт-Петербург). Банковские реквизиты счета предоставляются по запросу на <a href="mailto:support@medlectures.ru" className="text-orange-dark underline">support@medlectures.ru</a>.
              </p>

              <h4 className="font-bold text-dark pt-2">2. Способы оплаты</h4>
              <ul className="list-disc list-inside space-y-1 pl-2 text-xs">
                <li><strong>Система быстрых платежей (СБП):</strong> оплата по QR-коду через любое мобильное банковское приложение (0% комиссии).</li>
                <li><strong>Банковские карты:</strong> МИР, Visa, Mastercard любых российских банков.</li>
                <li><strong>T-Pay / SberPay:</strong> мгновенная быстрая оплата в приложении банка в 1 касание.</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">3. Порядок предоставления доступа и чеки самозанятого</h4>
              <p>
                Доступ к оплаченным материалам активируется мгновенно в личном кабинете на Сайте сразу после подтверждения транзакции. Чек самозанятого из приложения «Мой налог» формируется автоматически и направляется на email, указанный Заказчиком при оплате, в соответствии с Федеральным законом № 422-ФЗ.
              </p>

              <h4 className="font-bold text-dark pt-2">4. Правила и порядок возврата денежных средств</h4>
              <p>
                4.1. В соответствии со статьей 32 Закона РФ «О защите прав потребителей», Заказчик вправе отказаться от исполнения договора в течение <strong>14 (четырнадцати) календарных дней</strong> с момента оплаты.
              </p>
              <p>
                4.2. Для оформления возврата Заказчик направляет заявление в свободной форме на адрес электронной почты службы поддержки: <a href="mailto:support@medlectures.ru" className="text-orange-dark underline font-medium">support@medlectures.ru</a> с указанием ФИО, email аккаунта и номера транзакции.
              </p>
              <p>
                4.3. Срок рассмотрения заявления на возврат составляет <strong>до 3 (трех) рабочих дней</strong> с момента получения заявления.
              </p>
              <p>
                4.4. Возврат денежных средств осуществляется тем же способом, которым была совершена оплата (на банковскую карту Заказчика или счет СБП), в срок <strong>от 1 до 5 рабочих дней</strong> после одобрения заявления.
              </p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-neutral-100 flex items-center justify-between gap-2 shrink-0 bg-neutral-50 rounded-b-card">
          <span className="text-[11px] text-neutral-600 font-mono-med">
            Поставщик: Самозанятый Абасов М. М. · ИНН: 780535095202
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2 px-5 min-h-[44px] cursor-pointer shrink-0"
          >
            Закрыть
          </button>
        </div>

      </div>
    </div>
  );
};
