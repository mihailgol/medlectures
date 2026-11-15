import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { paymentPlans } from '../data/initialData';
import { PaymentPlanId } from '../types';
import { 
  X, 
  Check, 
  ShieldCheck, 
  CreditCard, 
  QrCode, 
  Zap, 
  Sparkles, 
  Lock, 
  CheckCircle2, 
  ArrowRight,
  Receipt,
  HelpCircle
} from 'lucide-react';

export const PaymentModal: React.FC = () => {
  const { 
    isPaymentModalOpen, 
    closePaymentModal, 
    upgradeActiveUserToPremium, 
    profile, 
    selectedPaymentPlan 
  } = useApp();

  const [selectedPlanId, setSelectedPlanId] = useState<PaymentPlanId>(selectedPaymentPlan || 'year');
  const [paymentMethod, setPaymentMethod] = useState<'sbp' | 'card' | 'tpay'>('sbp');
  
  // 54-FZ Electronic Receipt Email
  const initialEmail = profile.email && !profile.email.includes('guest_device') && !profile.email.endsWith('@student.med.ru')
    ? profile.email
    : '';
  const [customerEmail, setCustomerEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Mandatory consents per payment aggregator requirements (unchecked by default)
  const [agreedOffer, setAgreedOffer] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastTxId, setLastTxId] = useState('');

  // Close modal on Escape key
  useEffect(() => {
    if (!isPaymentModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePaymentModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaymentModalOpen, closePaymentModal]);

  if (!isPaymentModalOpen) return null;

  const activePlan = paymentPlans.find(p => p.id === selectedPlanId) || paymentPlans[1];

  const validateEmail = (val: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  };

  const handlePay = async () => {
    const trimmedEmail = customerEmail.trim();
    if (!validateEmail(trimmedEmail)) {
      setEmailError('Пожалуйста, укажите корректный email для отправки чека (54-ФЗ).');
      return;
    }
    if (!agreedOffer || !agreedPrivacy) {
      setEmailError('Для оплаты необходимо принять условия оферты и согласие на обработку данных.');
      return;
    }
    setEmailError(null);
    setIsProcessing(true);

    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlanId,
          paymentMethod,
          email: trimmedEmail,
          userId: profile.id !== 'guest_device' ? profile.id : undefined,
          agreedOffer: true,
          agreedPrivacy: true,
          agreedAt: new Date().toISOString(),
          offerVersion: '29.10.2026'
        })
      });
      const data = await res.json();
      if (data.success && data.confirmationUrl) {
        window.location.href = data.confirmationUrl;
        return;
      }
      setEmailError(data.error || 'Ошибка инициализации платежа. Пожалуйста, попробуйте позже.');
    } catch (err) {
      console.error('Payment request failed:', err);
      setEmailError('Не удалось соединиться с платёжным сервером. Проверьте интернет-соединение.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinish = () => {
    setIsSuccess(false);
    closePaymentModal();
  };

  return (
    <div 
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closePaymentModal();
        }
      }}
    >
      <div className="bg-white rounded-[24px] sm:rounded-card w-full max-w-lg sm:max-w-xl md:max-w-2xl shadow-float border border-neutral-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-dark text-white p-5 sm:p-6 lg:p-7 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex items-start justify-between relative z-10">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-orange text-white rounded-pill px-3 py-1 text-[11px] font-mono-med font-bold uppercase tracking-wider mb-2.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Образовательный тариф MedLectures Pro</span>
              </div>
              <h2 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold leading-tight">
                Полный доступ к курсам и тестированию
              </h2>
              <p className="text-neutral-300 text-xs sm:text-sm mt-1 max-w-md">
                11 медицинских дисциплин, ситуационные клинические задачи, аккредитационные билеты и неограниченное онлайн-изучение.
              </p>
            </div>

            <button
              onClick={closePaymentModal}
              disabled={isProcessing}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors shrink-0 disabled:opacity-50"
              title="Закрыть"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between text-[11px] sm:text-xs text-neutral-400">
            <span>Доступ будет привязан к email:</span>
            <span className="font-semibold text-white bg-[#262626] px-2.5 py-1 rounded-pill border border-neutral-700">
              {customerEmail || profile.email || 'Укажите email ниже'}
            </span>
          </div>
        </div>

        {/* Content Body */}
        {!isSuccess ? (
          <div className="p-5 sm:p-6 lg:p-7 space-y-5 sm:space-y-6">
            {/* 1. Plans Selector */}
            <div className="space-y-2.5">
              <label className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark block">
                Выберите тарифный план:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {paymentPlans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`relative rounded-card p-3.5 sm:p-4 border-2 cursor-pointer transition-all flex flex-col justify-between text-left ${
                        isSelected
                          ? 'border-orange bg-orange/5 shadow-sm'
                          : 'border-neutral-200 hover:border-neutral-300 bg-white'
                      }`}
                    >
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-dark leading-snug">
                          {plan.title}
                        </h4>
                        <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                          {plan.description}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-neutral-100 flex items-baseline gap-1.5">
                        <span className="font-mono-med text-lg sm:text-xl font-bold text-dark">
                          {plan.price} ₽
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Payment Method Tabs */}
            <div className="space-y-3">
              <label className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark block">
                Способ оплаты:
              </label>

              <div className="grid grid-cols-3 gap-2 p-1 bg-neutral-100 rounded-pill">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('sbp')}
                  className={`py-2 px-3 rounded-pill text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === 'sbp'
                      ? 'bg-white text-dark shadow-sm font-semibold'
                      : 'text-neutral-600 hover:text-dark'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-orange" />
                  <span>СБП QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2 px-3 rounded-pill text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === 'card'
                      ? 'bg-white text-dark shadow-sm font-semibold'
                      : 'text-neutral-600 hover:text-dark'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-orange" />
                  <span>Карта</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('tpay')}
                  className={`py-2 px-3 rounded-pill text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === 'tpay'
                      ? 'bg-white text-dark shadow-sm font-semibold'
                      : 'text-neutral-600 hover:text-dark'
                  }`}
                >
                  <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                  <span>T-Pay</span>
                </button>
              </div>

              {/* SBP View */}
              {paymentMethod === 'sbp' && (
                <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white p-2 rounded-item border border-neutral-300 shadow-sm shrink-0 flex items-center justify-center relative">
                    <QrCode className="w-10 h-10 sm:w-12 sm:h-12 text-dark" />
                    <span className="absolute bottom-1 right-1 text-[8px] font-mono font-bold bg-dark text-white px-1 rounded">СБП</span>
                  </div>

                  <div className="space-y-1 text-xs text-neutral-600">
                    <div className="font-semibold text-dark text-sm flex items-center justify-center sm:justify-start gap-1.5">
                      <span>Система быстрых платежей (СБП)</span>
                    </div>
                    <p>
                      Оплата по QR-коду или кнопке через приложение вашего мобильного банка (Сбер, Т-Банк, ВТБ, Альфа-Банк).
                    </p>
                    <p className="font-mono-med text-[11px] text-green-700 font-medium">
                      ✓ Комиссия 0% · Мгновенное подтверждение
                    </p>
                  </div>
                </div>
              )}

              {/* Card Form */}
              {paymentMethod === 'card' && (
                <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200 text-xs text-neutral-600 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-dark font-semibold text-sm">
                      <CreditCard className="w-4 h-4 text-orange" />
                      <span>Банковские карты РФ</span>
                    </div>
                    <span className="text-[10px] font-mono-med font-bold text-neutral-500 bg-white px-2 py-0.5 rounded border border-neutral-200 uppercase">
                      МИР · Visa · Mastercard
                    </span>
                  </div>
                  <p>
                    Безопасная оплата через защищенный платёжный шлюз Робокасса (Robokassa) по протоколу 3D-Secure.
                  </p>
                  <p className="font-mono-med text-[11px] text-green-700 font-medium">
                    ✓ Любые банки РФ · Без скрытых комиссий · Фискальный чек
                  </p>
                </div>
              )}

              {/* T-Pay View */}
              {paymentMethod === 'tpay' && (
                <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200 text-xs text-neutral-600 space-y-1.5">
                  <div className="flex items-center gap-2 text-dark font-semibold text-sm">
                    <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span>Быстрая оплата в 1 клик через T-Pay / SberPay</span>
                  </div>
                  <p>
                    Мгновенное подтверждение в приложении банка без ручного ввода реквизитов карты.
                  </p>
                  <p className="font-mono-med text-[11px] text-green-700 font-medium">
                    ✓ Авторизация в 1 касание · Защита платежа
                  </p>
                </div>
              )}
            </div>

            {/* Email for 54-FZ Receipt */}
            <div className="space-y-1.5 pt-1">
              <label className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark flex items-center justify-between">
                <span>Email для чека (54-ФЗ) и доступа:</span>
                <span className="text-[10px] text-neutral-400 font-normal lowercase">электронный чек ФНС</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={customerEmail}
                  onChange={e => {
                    setCustomerEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="student@example.com"
                  className={`w-full rounded-pill px-4 py-2.5 text-xs sm:text-sm font-mono-med text-dark border min-h-[44px] transition-all focus:outline-none ${
                    emailError
                      ? 'border-red-500 bg-red-50/40 focus:border-red-600'
                      : 'border-neutral-300 focus:border-orange bg-white'
                  }`}
                />
              </div>
              {emailError && (
                <p className="text-[11px] text-red-600 font-medium pl-1">
                  {emailError}
                </p>
              )}
            </div>

            {/* Benefits Checklist */}
            <div className="bg-neutral-50/80 rounded-card p-3.5 sm:p-4 border border-neutral-100 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Все 11 предметов: Химия, Анатомия, Физиология, Биология, Гистология, Биохимия, Микробиология, Хирургия, Гигиена, БЖД, Английский</span>
              </div>
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Интерактивное тестирование, экзаменационные билеты и подробный разбор ошибок</span>
              </div>
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Чтение оригиналов методических пособий и PDF в защищенном онлайн-ридере</span>
              </div>
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Официальный кассовый чек ФНС (54-ФЗ) и мгновенная активация на сайте</span>
              </div>
            </div>

            {/* Mandatory Consents per payment aggregator rules */}
            <div className="space-y-2 pt-2 border-t border-neutral-200/60 text-xs text-neutral-600">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedOffer}
                  onChange={e => setAgreedOffer(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-orange focus:ring-orange border-neutral-300 cursor-pointer shrink-0"
                />
                <span className="leading-snug">
                  Я принимаю условия{' '}
                  <a
                    href="/oferta"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="text-orange hover:text-orange-hover underline font-medium cursor-pointer"
                  >
                    публичной оферты
                  </a>{' '}
                  и{' '}
                  <a
                    href="/refund"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="text-orange hover:text-orange-hover underline font-medium cursor-pointer"
                  >
                    правил возврата
                  </a>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedPrivacy}
                  onChange={e => setAgreedPrivacy(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-orange focus:ring-orange border-neutral-300 cursor-pointer shrink-0"
                />
                <span className="leading-snug">
                  Я согласен на{' '}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange hover:text-orange-hover underline font-medium"
                  >
                    обработку персональных данных
                  </a>{' '}
                  в соответствии с 152-ФЗ
                </span>
              </label>
            </div>

            {/* CTA Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handlePay}
                disabled={isProcessing || !agreedOffer || !agreedPrivacy}
                className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-sm sm:text-base font-semibold py-3 sm:py-3.5 min-h-[50px] flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Обработка платежа...</span>
                  </div>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Перейти к оплате {activePlan.price} ₽</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>

              <div className="flex flex-col items-center justify-center gap-1.5 text-[11px] text-neutral-400 mt-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                  <span>Безопасное соединение TLS 1.3 · Мгновенная активация</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 text-center pt-1">
                  <a href="/oferta" target="_blank" rel="noopener noreferrer" className="underline hover:text-dark">Оферта</a>
                  <span>·</span>
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-dark">Политика (152-ФЗ)</a>
                  <span>·</span>
                  <a href="/refund" target="_blank" rel="noopener noreferrer" className="underline hover:text-dark">Возврат средств</a>
                  <span>·</span>
                  <a href="/contacts" target="_blank" rel="noopener noreferrer" className="underline hover:text-dark">Контакты</a>
                </div>
                <div className="text-[10px] text-neutral-400 text-center font-mono-med">
                  Самозанятый Абасов Магамед Мамедалиевич · ИНН: 780535095202 · support@medlectures.ru
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Success Screen */
          <div className="p-6 sm:p-8 text-center space-y-5 animate-in fade-in duration-300">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" />
            </div>

            <div>
              <h3 className="font-serif-med text-2xl sm:text-3xl font-bold text-dark">
                Оплата прошла успешно!
              </h3>
              <p className="text-neutral-600 text-xs sm:text-sm mt-1.5 max-w-md mx-auto">
                Тариф <span className="font-semibold text-orange">«{activePlan.title}»</span> активирован для студента <span className="font-semibold text-dark">{profile.name}</span>. Все 11 предметов и функции портала полностью разблокированы!
              </p>
            </div>

            <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200 text-xs text-left max-w-md mx-auto space-y-2">
              <div className="flex justify-between border-b border-neutral-200/60 pb-1.5">
                <span className="text-neutral-500">Номер транзакции:</span>
                <span className="font-mono-med font-bold text-dark">{lastTxId}</span>
              </div>
              <div className="flex justify-between border-b border-neutral-200/60 pb-1.5">
                <span className="text-neutral-500">Поставщик услуг:</span>
                <span className="font-mono-med font-medium text-dark text-right">Самозанятый Абасов М. М. (ИНН 780535095202)</span>
              </div>
              <div className="flex justify-between border-b border-neutral-200/60 pb-1.5">
                <span className="text-neutral-500">Сумма квитанции:</span>
                <span className="font-mono-med font-bold text-dark">{activePlan.price} ₽ (Оплачено)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Статус подписки:</span>
                <span className="text-green-600 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> PRO Активен
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinish}
              className="btn-pill bg-dark hover:bg-neutral-800 text-white text-sm sm:text-base font-semibold py-3 px-8 min-h-[48px] shadow-sm cursor-pointer"
            >
              Перейти к материалам
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
