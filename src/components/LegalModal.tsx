import React, { useState } from 'react';
import { X, ShieldCheck, FileText, CreditCard, Lock, Download, Building2 } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  initialTab?: 'terms' | 'privacy' | 'refund';
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, initialTab = 'terms', onClose }) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy' | 'refund'>(initialTab);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-white rounded-card w-full max-w-xl md:max-w-2xl lg:max-w-3xl shadow-float max-h-[88vh] flex flex-col border border-neutral-200">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-neutral-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0">
              <ShieldCheck className="w-5 h-5 text-orange" />
            </div>
            <div>
              <h2 className="font-serif-med text-lg sm:text-xl font-bold text-dark leading-tight">
                Правовая информация
              </h2>
              <p className="font-mono-med text-[11px] text-neutral-400 uppercase tracking-wider mt-0.5">
                Официальные документы MedLectures · ИНН: 780535095202
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 hover:text-dark transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-100 px-5 sm:px-6 pt-3 gap-2 sm:gap-4 overflow-x-auto shrink-0 bg-neutral-50/50">
          <button
            onClick={() => setActiveTab('terms')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'terms'
                ? 'border-orange text-orange'
                : 'border-transparent text-neutral-500 hover:text-dark'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Публичная оферта</span>
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'privacy'
                ? 'border-orange text-orange'
                : 'border-transparent text-neutral-500 hover:text-dark'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Политика конфиденциальности (152-ФЗ)</span>
          </button>

          <button
            onClick={() => setActiveTab('refund')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'refund'
                ? 'border-orange text-orange'
                : 'border-transparent text-neutral-500 hover:text-dark'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Оплата и возврат</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto text-xs sm:text-sm text-neutral-700 leading-relaxed space-y-4">
          
          {/* TAB 1: Публичная оферта */}
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                <div>
                  <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                    Договор публичной оферты на реализацию товаров/работ/услуг
                  </h3>
                  <p className="text-[11px] text-neutral-400 font-mono-med">
                    Дата вступления в силу «25» октября 2026 г. · Платформа MedLectures
                  </p>
                </div>
                <a
                  href="/materials/public_offer_medlectures.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med font-medium transition-colors shrink-0 shadow-xs cursor-pointer"
                  title="Скачать официальный PDF-документ оферты"
                >
                  <Download className="w-3.5 h-3.5 text-orange" />
                  <span>Скачать PDF</span>
                </a>
              </div>

              {/* Преамбула с ФИО и ИНН */}
              <div className="p-3.5 bg-orange/5 border border-orange/20 rounded-card space-y-1.5 text-xs text-neutral-700">
                <p>
                  Изложенный ниже текст условий является официальным публичным предложением (публичной офертой) <strong>Самозанятого Абасова Магамеда Мамедалиевича</strong> (ИНН: <strong>780535095202</strong>, далее — «<strong>Исполнитель</strong>») заключить Договор о реализации дистанционных образовательных, информационных и методических услуг (далее — «<strong>Договор</strong>») в соответствии с п. 2 ст. 437 Гражданского кодекса Российской Федерации.
                </p>
                <p className="text-neutral-500 text-[11px]">
                  Договор считается заключенным и приобретает юридическую силу с момента совершения Заказчиком оплаты вознаграждения на Сайте Исполнителя, что означает безоговорочный акцепт всех условий оферты.
                </p>
              </div>

              <h4 className="font-bold text-dark pt-2">I. Термины и определения</h4>
              <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs">
                <li><strong>Исполнитель</strong> — плательщик налога на профессиональный доход (НПД) Самозанятый Абасов Магамед Мамедалиевич, ИНН 780535095202.</li>
                <li><strong>Заказчик</strong> — физическое или юридическое лицо, осуществившее акцепт настоящей оферты путем оплаты выбранного тарифного плана.</li>
                <li><strong>Сайт Исполнителя</strong> — официальный интернет-ресурс MedLectures, расположенный в сети Интернет по адресу <code>medlectures.ru</code>.</li>
                <li><strong>Услуги</strong> — предоставление доступа к интерактивным медицинским тестам, клиническим конспектам, билетам к экзаменам и методическим материалам по 11 медицинским дисциплинам.</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">II. Предмет Договора</h4>
              <p>
                2.1. Предметом Договора, заключаемого Заказчиком путем акцепта настоящей Оферты через совершение конклюдентных действий (оплата вознаграждения), является реализация Исполнителем Заказчику образовательно-информационных услуг дистанционного доступа к учебным материалам платформы MedLectures (Химия, Английский язык, Биология, Анатомия, Гистология, БЖД, Нормальная физиология, Биохимия, Микробиология, Оперативная хирургия, Гигиена).
              </p>

              <h4 className="font-bold text-dark pt-2">III. Заключение Договора и порядок расчетов</h4>
              <p>
                3.1. Заказчик считается присоединившимся к условиям настоящей Оферты, а Договор заключенным — с момента поступления оплаты на счет Исполнителя.
              </p>
              <p>
                3.2. Оплата производится безналичным расчетом в рублях РФ с использованием Системы быстрых платежей (СБП), банковских карт национальной платежной системы МИР, Visa, MasterCard или сервисов T-Pay.
              </p>
              <p>
                3.3. Доступ к учебным материалам предоставляется Заказчику в личном кабинете на Сайте сразу после подтверждения факта оплаты платежным шлюзом.
              </p>

              <h4 className="font-bold text-dark pt-2">IV. Интеллектуальная собственность</h4>
              <p>
                4.1. Все результаты интеллектуальной деятельности, представленные на Сайте (конспекты, тестовые банки вопросов, иллюстрации, клинические разборы), являются объектами авторских прав и охраняются в соответствии с законодательством РФ.
              </p>
              <p>
                4.2. Доступ предоставляется исключительно для личного некоммерческого изучения. Запрещается копирование, тиражирование, перепродажа или распространение контента без письменного согласия Исполнителя.
              </p>

              <h4 className="font-bold text-dark pt-2">V. Сведения об Исполнителе и банковские реквизиты</h4>
              <div className="bg-neutral-50 rounded-card p-4 sm:p-5 border border-neutral-200/90 space-y-3 text-xs font-mono-med">
                <div className="flex items-center gap-2 text-dark font-sans font-bold text-sm">
                  <Building2 className="w-4 h-4 text-orange" />
                  <span>Реквизиты поставщика услуг:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-neutral-700">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">Исполнитель:</span>
                    <strong className="text-dark font-sans font-semibold text-xs sm:text-sm">Самозанятый Абасов Магамед Мамедалиевич</strong>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">ИНН:</span>
                    <strong className="text-dark font-mono text-sm sm:text-base font-bold text-orange">780535095202</strong>
                  </div>

                  <div className="sm:col-span-2 space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">Адрес места нахождения:</span>
                    <span className="text-neutral-800">198515, г. Санкт-Петербург, Калининский р-н, ул. Васенко, д. 12</span>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">Банк:</span>
                    <span className="text-neutral-800">АО "ТБанк"</span>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">БИК:</span>
                    <span className="font-mono text-neutral-800">044525974</span>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">Расчетный счет (р/с):</span>
                    <span className="font-mono text-neutral-800">40817810100075660994</span>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-neutral-400 block uppercase">Корреспондентский счет (к/с):</span>
                    <span className="font-mono text-neutral-800">30101810145250000974</span>
                  </div>

                  <div className="sm:col-span-2 pt-2 border-t border-neutral-200/70 flex flex-wrap gap-x-6 gap-y-1.5 text-[11px]">
                    <div>
                      <span className="text-neutral-400">Контактный email: </span>
                      <a href="mailto:magamedabasov07@gmail.com" className="text-orange font-medium hover:underline">
                        magamedabasov07@gmail.com
                      </a>
                    </div>
                    <div>
                      <span className="text-neutral-400">Служба поддержки: </span>
                      <a href="mailto:support@medlectures.ru" className="text-orange font-medium hover:underline">
                        support@medlectures.ru
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Политика конфиденциальности */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                Политика обработки персональных данных (ФЗ № 152-ФЗ РФ)
              </h3>
              <p className="text-[11px] text-neutral-400 font-mono-med">
                Оператор: Самозанятый Абасов Магамед Мамедалиевич (ИНН: 780535095202, г. Санкт-Петербург)
              </p>

              <div className="p-3 bg-neutral-50 rounded-card border border-neutral-200 text-xs text-neutral-600">
                Настоящая Политика определяет порядок обработки и меры по обеспечению безопасности персональных данных, предпринимаемые <strong>Самозанятым Абасовым М. М.</strong> в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных».
              </div>

              <h4 className="font-bold text-dark pt-2">1. Категории обрабатываемых данных</h4>
              <p>
                Платформа MedLectures обрабатывает следующие минимально необходимые данные пользователей:
              </p>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li>Имя и фамилия студента;</li>
                <li>Адрес электронной почты (e-mail) для входа и направления чеков;</li>
                <li>Наименование медицинского университета, факультета и курса обучения;</li>
                <li>История прохождения контрольных тестов и академический прогресс;</li>
                <li>Технические обезличенные данные (файлы cookie, IP-адрес для сессии).</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">2. Цели обработки персональных данных</h4>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li>Предоставления доступа к учебным курсам и сохранения результатов тестирования;</li>
                <li>Идентификации студента при переходе между устройствами (смартфон/ноутбук);</li>
                <li>Исполнения требований законодательства РФ о кассовых чеках (54-ФЗ).</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">3. Безопасность и защита данных</h4>
              <p>
                3.1. Передача данных осуществляется по защищенному протоколу HTTPS с шифрованием TLS 1.3.
              </p>
              <p>
                3.2. Персональные данные хранятся на серверах, расположенных на территории Российской Федерации (Санкт-Петербург).
              </p>
              <p>
                3.3. Данные банковских карт не сохраняются и не обрабатываются сайтом — они вводятся напрямую в защищенной форме сертифицированного банка-эквайера.
              </p>
            </div>
          )}

          {/* TAB 3: Оплата и возврат */}
          {activeTab === 'refund' && (
            <div className="space-y-4">
              <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                Условия оплаты, безопасность платежей и правила возврата
              </h3>

              <div className="p-3.5 bg-neutral-50 rounded-card border border-neutral-200/80 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-dark">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>Безопасность онлайн-платежей</span>
                </div>
                <p className="text-xs text-neutral-600">
                  Услуга оплаты через интернет осуществляется в соответствии с правилами международных платежных систем Visa, MasterCard и платежной системы МИР на принципах соблюдения конфиденциальности и безопасности совершения платежа с использованием современных методов проверки, шифрования и передачи данных по закрытым каналам связи.
                </p>
              </div>

              <h4 className="font-bold text-dark pt-2">1. Сведения о получателе платежей</h4>
              <p>
                Получатель денежных средств: <strong>Самозанятый Абасов Магамед Мамедалиевич</strong> (ИНН: <strong>780535095202</strong>, р/с 40817810100075660994 в АО "ТБанк").
              </p>

              <h4 className="font-bold text-dark pt-2">2. Способы оплаты</h4>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li><strong>Система быстрых платежей (СБП):</strong> оплата по QR-коду через любое банковское приложение без ввода реквизитов карты (0% комиссии).</li>
                <li><strong>Банковские карты:</strong> МИР, Visa, MasterCard любых российских банков.</li>
                <li><strong>T-Pay / SberPay:</strong> мгновенная оплата в один клик.</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">3. Правила и порядок возврата средств</h4>
              <p>
                3.1. В соответствии со статьей 32 Закона РФ «О защите прав потребителей», Заказчик вправе отказаться от исполнения договора в течение <strong>14 (четырнадцати) календарных дней</strong> с момента оплаты, если доступ к учебным материалам не был использован в полном объеме.
              </p>
              <p>
                3.2. Для оформления возврата Заказчику достаточно направить письменное обращение на электронную почту Исполнителя: <a href="mailto:magamedabasov07@gmail.com" className="text-orange underline font-medium">magamedabasov07@gmail.com</a> или <a href="mailto:support@medlectures.ru" className="text-orange underline font-medium">support@medlectures.ru</a> с указанием ФИО, email аккаунта и номера транзакции.
              </p>
              <p>
                3.3. Возврат денежных средств осуществляется на ту же банковскую карту или счет СБП, с которого была произведена оплата, в срок от 1 до 5 рабочих дней.
              </p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-neutral-100 flex items-center justify-between shrink-0 bg-neutral-50 rounded-b-card">
          <span className="text-[11px] text-neutral-400 font-mono-med">
            Поставщик: Самозанятый Абасов М. М. · ИНН: 780535095202
          </span>
          <button
            onClick={onClose}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2 px-5 min-h-[38px] cursor-pointer"
          >
            Закрыть
          </button>
        </div>

      </div>
    </div>
  );
};
