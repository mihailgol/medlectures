import React, { useState } from 'react';
import { X, ShieldCheck, FileText, CreditCard, Lock } from 'lucide-react';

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
                Официальные документы MedLectures
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 hover:text-dark transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-100 px-5 sm:px-6 pt-3 gap-2 sm:gap-4 overflow-x-auto shrink-0 bg-neutral-50/50">
          <button
            onClick={() => setActiveTab('terms')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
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
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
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
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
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
              <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                Договор публичной оферты на оказание образовательных информационных услуг
              </h3>
              <p className="text-[11px] text-neutral-400 font-mono-med">
                Редакция от 23 октября 2026 г. · Платформа MedLectures
              </p>

              <h4 className="font-bold text-dark pt-2">1. Общие положения</h4>
              <p>
                1.1. Настоящий документ является официальным предложением (публичной офертой) образовательного портала <strong>MedLectures</strong> и содержит все существенные условия предоставления доступа к электронным учебным материалам, медицинским тестам, конспектам и лекциям.
              </p>
              <p>
                1.2. В соответствии со статьей 437 Гражданского кодекса РФ (ГК РФ), в случае принятия изложенных ниже условий и совершения оплаты услуг физическое лицо, производящее акцепт этой оферты, становится <strong>Пользователем</strong> (Заказчиком).
              </p>

              <h4 className="font-bold text-dark pt-2">2. Предмет оферты</h4>
              <p>
                2.1. Исполнитель предоставляет Пользователю дистанционный доступ к базе знаний, клиническим тестам и лекциям по дисциплинам (Химия, Английский язык, Биология, Анатомия, Гистология, БЖД, Нормальная физиология, Биохимия, Микробиология, Оперативная хирургия, Гигиена) в соответствии с выбранным тарифным планом («Семестр», «Учебный год», «Вечный доступ»).
              </p>

              <h4 className="font-bold text-dark pt-2">3. Стоимость услуг и порядок расчетов</h4>
              <p>
                3.1. Стоимость доступа определяется действующими тарифами: «Семестр» (890 ₽), «Учебный год» (1 790 ₽), «Вечный доступ» (2 990 ₽).
              </p>
              <p>
                3.2. Оплата производится безналичным расчетом через российские платежные системы (СБП, банковские карты МИР, Visa, MasterCard, T-Pay).
              </p>
              <p>
                3.3. Доступ открывается автоматически в течение 1–5 минут после подтверждения факта оплаты платежным шлюзом.
              </p>

              <h4 className="font-bold text-dark pt-2">4. Интеллектуальная собственность</h4>
              <p>
                4.1. Все учебные материалы, тестовые задания, конспекты и схемы защищены законодательством об интеллектуальной собственности. Пользователю предоставляется право индивидуального ознакомления без права коммерческого распространения или перепродажи.
              </p>
            </div>
          )}

          {/* TAB 2: Политика конфиденциальности */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                Политика обработки персональных данных (ФЗ № 152-ФЗ РФ)
              </h3>
              <p className="text-[11px] text-neutral-400 font-mono-med">
                Соответствует требованиям Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных»
              </p>

              <h4 className="font-bold text-dark pt-2">1. Категории обрабатываемых данных</h4>
              <p>
                Платформа MedLectures обрабатывает следующие минимально необходимые данные пользователей:
              </p>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li>Имя и фамилия студента;</li>
                <li>Адрес электронной почты (e-mail) для входа и отправки электронных чеков;</li>
                <li>Наименование медицинского университета, факультета и курса обучения;</li>
                <li>История прохождения контрольных тестов и академический прогресс;</li>
                <li>Технические обезличенные данные (файлы cookie, IP-адрес для сессии).</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">2. Цели обработки персональных данных</h4>
              <p>
                Обработка персональных данных осуществляется исключительно в целях:
              </p>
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
                3.2. Персональные данные хранятся на серверах, расположенных на территории Российской Федерации (Санкт-Петербург / Москва).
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

              <h4 className="font-bold text-dark pt-2">1. Способы оплаты</h4>
              <ul className="list-disc list-inside space-y-1 pl-2">
                <li><strong>Система быстрых платежей (СБП):</strong> оплата по QR-коду через любое банковское приложение без ввода реквизитов карты (0% комиссии).</li>
                <li><strong>Банковские карты:</strong> МИР, Visa, MasterCard любых российских банков.</li>
                <li><strong>T-Pay / SberPay:</strong> мгновенная оплата в один клик.</li>
              </ul>

              <h4 className="font-bold text-dark pt-2">2. Правила и порядок возврата средств</h4>
              <p>
                2.1. В соответствии со статьей 32 Закона РФ «О защите прав потребителей», Пользователь вправе отказаться от исполнения договора в течение <strong>14 (четырнадцати) календарных дней</strong> с момента оплаты, если учебные материалы не были использованы в полном объеме.
              </p>
              <p>
                2.2. Для оформления возврата Пользователю достаточно направить обращение на электронную почту службы поддержки с указанием email аккаунта и номера транзакции.
              </p>
              <p>
                2.3. Возврат денежных средств осуществляется на ту же банковскую карту или счет СБП, с которого была произведена оплата, в срок от 1 до 5 рабочих дней.
              </p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-neutral-100 flex items-center justify-between shrink-0 bg-neutral-50 rounded-b-card">
          <span className="text-[11px] text-neutral-400 font-mono-med">
            Платформа для медицинских вузов · 2026
          </span>
          <button
            onClick={onClose}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2 px-5 min-h-[38px]"
          >
            Понятно
          </button>
        </div>

      </div>
    </div>
  );
};
