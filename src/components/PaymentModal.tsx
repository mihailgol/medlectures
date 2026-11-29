import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { paymentPlans } from '../data/initialData';
import { PaymentPlanId } from '../types';
import { 
  X, 
  ShieldCheck, 
  CreditCard, 
  QrCode, 
  Zap, 
  Lock, 
  CheckCircle2, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const PaymentModal: React.FC = () => {
  const { 
    isPaymentModalOpen, 
    closePaymentModal, 
    profile, 
    selectedPaymentPlan,
    isAuthenticated,
    setIsProfileOpen,
    setProfileModalTab
  } = useApp();

  const [selectedPlanId, setSelectedPlanId] = useState<PaymentPlanId>(selectedPaymentPlan || 'year');
  const [paymentMethod, setPaymentMethod] = useState<'sbp' | 'card' | 'tpay'>('sbp');
  
  // Receipt Email (NPD 422-FZ / Moy Nalog)
  const initialEmail = profile.email && !profile.email.includes('guest_device') && !profile.email.endsWith('@student.med.ru')
    ? profile.email
    : '';
  const [customerEmail, setCustomerEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Mandatory checkboxes for self-preparation, offer, and 152-FZ privacy (UNCHECKED by default)
  const [agreedSelfPreparation, setAgreedSelfPreparation] = useState(false);
  const [agreedOffer, setAgreedOffer] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastTxId, setLastTxId] = useState('');

  // Update selected plan and reset state when opened
  useEffect(() => {
    if (isPaymentModalOpen) {
      if (selectedPaymentPlan) setSelectedPlanId(selectedPaymentPlan);
      setAgreedSelfPreparation(false);
      setAgreedOffer(false);
      setAgreedPrivacy(false);
      setEmailError(null);
      if (profile.email && !profile.email.includes('guest_device') && !profile.email.endsWith('@student.med.ru')) {
        setCustomerEmail(profile.email);
      }
    }
  }, [isPaymentModalOpen, selectedPaymentPlan, profile.email]);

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

  const isEmailValid = validateEmail(customerEmail);
  const isUserLoggedIn = Boolean(isAuthenticated && profile.id && profile.id !== 'guest_device');

  const handlePay = async () => {
    if (!isUserLoggedIn) {
      setEmailError('Для оформления доступа необходимо войти в аккаунт.');
      return;
    }
    const trimmedEmail = customerEmail.trim();
    if (!validateEmail(trimmedEmail)) {
      setEmailError('Укажите корректный email для отправки чека из приложения «Мой налог».');
      return;
    }
    if (!agreedSelfPreparation || !agreedOffer || !agreedPrivacy) {
      setEmailError('Для перехода к оплате необходимо подтвердить все три обязательных согласия.');
      return;
    }
    setEmailError(null);
    setIsProcessing(true);

    const DISCLAIMER_TEXT = 'Я понимаю, что оплачиваю доступ к учебным материалам для самостоятельной подготовки, а не оценку или результат экзамена. Результат не гарантируется, ответственность за подготовку и результат несу я';

    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlanId,
          paymentMethod,
          email: trimmedEmail,
          userId: profile.id,
          agreedSelfPreparation: true,
          agreedText: DISCLAIMER_TEXT,
          agreedOffer: true,
          agreedPrivacy: true,
          offerVersion: '23.11.2026 (п. 2.4)'
        })
      });
      const data = await res.json();
      if (data.success && data.confirmationUrl) {
        window.location.href = data.confirmationUrl;
        return;
      }
      setEmailError(data.error || 'Ошибка инициализации платежа. Попробуйте позже.');
    } catch (err) {
      console.error('Payment request failed:', err);
      setEmailError('Не удалось соединиться с платёжным сервером.');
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
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Подтверждение оплаты"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) {
          closePaymentModal();
        }
      }}
    >
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-md shadow-2xl border border-neutral-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        
        {/* Compact Header */}
        <div className="bg-dark text-white px-4 sm:px-5 py-2.5 sm:py-3.5 flex items-center justify-between border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-orange animate-pulse" />
            <span className="font-mono-med text-xs font-bold uppercase tracking-wider text-neutral-200">
              Подтверждение оплаты
            </span>
          </div>
          <button
            type="button"
            onClick={closePaymentModal}
            disabled={isProcessing}
            aria-label="Закрыть окно оплаты"
            className="w-10 h-10 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
            title="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        {!isSuccess ? (
          !isUserLoggedIn ? (
            /* Auth Requirement Gate */
            <div className="p-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-orange/10 text-orange-dark flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-serif-med text-lg font-bold text-dark">
                  Войдите для оформления доступа
                </h3>
                <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed max-w-sm mx-auto">
                  Подписка и чек самозанятого из «Мой налог» привязываются к вашему аккаунту студента, чтобы материалы были доступны на всех ваших устройствах.
                </p>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    closePaymentModal();
                    setProfileModalTab('accounts');
                    setIsProfileOpen(true);
                  }}
                  className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold bg-orange-cta hover:bg-orange-hover text-white shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] min-h-[44px]"
                >
                  <span>Войти / Зарегистрироваться</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[11px] text-neutral-600">
                Вход через Telegram, ВКонтакте или по Email
              </p>
            </div>
          ) : (
            <div className="p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
              
              {/* 1. Selected Plan & Price Badge */}
              <div className="flex items-center justify-between bg-neutral-50 px-3 py-2 sm:p-3 rounded-xl border border-neutral-200">
                <div>
                  <span className="text-[10px] font-mono-med font-bold uppercase tracking-wider text-orange-dark block">
                    Выбранный тариф
                  </span>
                  <h3 className="font-serif-med text-sm sm:text-lg font-bold text-dark leading-snug">
                    {activePlan.title}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="font-mono-med text-lg sm:text-2xl font-bold text-dark block leading-none">
                    {activePlan.price} ₽
                  </span>
                  <span className="text-[10px] text-neutral-600 font-mono-med">
                    {activePlan.id === 'lifetime' ? 'навсегда' : activePlan.id === 'year' ? '10 мес.' : '4 мес.'}
                  </span>
                </div>
              </div>

              {/* Tariff Switcher Pills */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-xl">
                {paymentPlans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer min-h-[34px] ${
                        isSelected
                          ? 'bg-white text-dark shadow-xs font-bold'
                          : 'text-neutral-600 hover:text-dark'
                      }`}
                    >
                      {plan.id === 'semester' ? 'Семестр' : plan.id === 'year' ? 'Год' : 'Навсегда'} {plan.price} ₽
                    </button>
                  );
                })}
              </div>

              {/* 2. Email for NPD / Moy Nalog Receipt */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono-med font-semibold text-neutral-700 block">
                  Email для чека («Мой налог») и доступа:
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={e => {
                    setCustomerEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="student@example.com"
                  className={`w-full rounded-xl px-3 py-2 text-xs sm:text-sm font-mono-med text-dark border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[40px] ${
                    emailError
                      ? 'border-red-500 bg-red-50/40 focus:border-red-600'
                      : 'border-neutral-300 focus:border-orange-cta bg-white'
                  }`}
                />
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-neutral-600 px-0.5">
                  <span>Чек будет отправлен на этот адрес</span>
                  {isEmailValid ? (
                    <span className="text-emerald-700 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Корректно
                    </span>
                  ) : (
                    <span className="text-amber-800 text-[10px] font-medium">Обязательно для чека</span>
                  )}
                </div>
                {emailError && (
                  <p className="text-[11px] text-red-700 font-medium pl-1 leading-tight">
                    {emailError}
                  </p>
                )}
              </div>

              {/* 3. Payment Method Compact Selector */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('sbp')}
                  className={`py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-all cursor-pointer min-h-[38px] ${
                    paymentMethod === 'sbp'
                      ? 'border-orange-cta bg-orange/10 text-orange-dark font-bold'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>СБП QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-all cursor-pointer min-h-[38px] ${
                    paymentMethod === 'card'
                      ? 'border-orange-cta bg-orange/10 text-orange-dark font-bold'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Карта</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('tpay')}
                  className={`py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-all cursor-pointer min-h-[38px] ${
                    paymentMethod === 'tpay'
                      ? 'border-orange-cta bg-orange/10 text-orange-dark font-bold'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                  <span>T-Pay</span>
                </button>
              </div>

              {/* 4. MANDATORY EXPLICIT CONSENTS (3 unchecked checkboxes, compact for 360x800) */}
              <div className={`p-2.5 sm:p-3 rounded-xl border transition-colors space-y-1.5 ${
                agreedSelfPreparation && agreedOffer && agreedPrivacy
                  ? 'border-emerald-500/60 bg-emerald-50/40'
                  : 'border-orange/50 bg-orange/5'
              }`}>
                <label className="flex items-start gap-2 cursor-pointer select-none py-0.5">
                  <input
                    type="checkbox"
                    checked={agreedSelfPreparation}
                    onChange={e => {
                      setAgreedSelfPreparation(e.target.checked);
                      if (emailError) setEmailError(null);
                    }}
                    className="w-4 h-4 mt-0.5 rounded text-orange-cta focus:ring-orange-cta border-neutral-400 cursor-pointer shrink-0 accent-[#C84600]"
                  />
                  <span className="text-[11px] sm:text-xs font-semibold text-dark leading-snug">
                    Оплачиваю доступ к учебным материалам для самостоятельной подготовки, а не оценку/результат экзамена.
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer select-none py-0.5">
                  <input
                    type="checkbox"
                    checked={agreedOffer}
                    onChange={e => {
                      setAgreedOffer(e.target.checked);
                      if (emailError) setEmailError(null);
                    }}
                    className="w-4 h-4 mt-0.5 rounded text-orange-cta focus:ring-orange-cta border-neutral-400 cursor-pointer shrink-0 accent-[#C84600]"
                  />
                  <span className="text-[11px] text-neutral-700 leading-snug">
                    Принимаю условия{' '}
                    <a
                      href="/oferta"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="text-orange-dark hover:text-orange-hover underline font-semibold"
                    >
                      публичной оферты (п. 2.4 от 23.11.2026)
                    </a>
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer select-none py-0.5">
                  <input
                    type="checkbox"
                    checked={agreedPrivacy}
                    onChange={e => {
                      setAgreedPrivacy(e.target.checked);
                      if (emailError) setEmailError(null);
                    }}
                    className="w-4 h-4 mt-0.5 rounded text-orange-cta focus:ring-orange-cta border-neutral-400 cursor-pointer shrink-0 accent-[#C84600]"
                  />
                  <span className="text-[11px] text-neutral-700 leading-snug">
                    Согласен с{' '}
                    <a
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="text-orange-dark hover:text-orange-hover underline font-semibold"
                    >
                      политикой обработки ПДн (152-ФЗ)
                    </a>
                  </span>
                </label>
              </div>

              {/* 5. CTA Button (Disabled until email is valid and all 3 checkboxes are ticked) */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={handlePay}
                  disabled={isProcessing || !agreedSelfPreparation || !agreedOffer || !agreedPrivacy || !isEmailValid || !isUserLoggedIn}
                  className={`w-full py-2.5 sm:py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all min-h-[44px] ${
                    agreedSelfPreparation && agreedOffer && agreedPrivacy && isEmailValid && isUserLoggedIn && !isProcessing
                      ? 'bg-orange-cta hover:bg-orange-hover text-white shadow-sm cursor-pointer active:scale-[0.99]'
                      : 'bg-neutral-200 text-neutral-600 cursor-not-allowed'
                  }`}
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Переход в Robokassa...</span>
                    </div>
                  ) : !isEmailValid ? (
                    <span>Укажите email для получения чека</span>
                  ) : !(agreedSelfPreparation && agreedOffer && agreedPrivacy) ? (
                    <span>Подтвердите все 3 согласия выше</span>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Перейти к оплате {activePlan.price} ₽</span>
                      <ArrowRight className="w-4 h-4 ml-0.5" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[10px] text-neutral-600 font-mono-med mt-1.5 text-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Шлюз Robokassa · Чек самозанятого («Мой налог»)</span>
                </div>
              </div>
            </div>
          )
        ) : (
          /* Success Screen */
          <div className="p-6 text-center space-y-4 animate-in fade-in duration-200">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="font-serif-med text-xl font-bold text-dark">
                Оплата прошла успешно!
              </h3>
              <p className="text-neutral-600 text-xs mt-1">
                Тариф «{activePlan.title}» активирован. Материалы открыты.
              </p>
            </div>

            <button
              type="button"
              onClick={handleFinish}
              className="w-full btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2.5 px-6 shadow-sm cursor-pointer"
            >
              Перейти к материалам
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
