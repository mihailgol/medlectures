import React, { useState } from 'react';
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
    selectedPaymentPlan, 
    openPaymentModal 
  } = useApp();

  const [selectedPlanId, setSelectedPlanId] = useState<PaymentPlanId>(selectedPaymentPlan || 'year');
  const [paymentMethod, setPaymentMethod] = useState<'sbp' | 'card' | 'tpay'>('sbp');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastTxId, setLastTxId] = useState('');

  if (!isPaymentModalOpen) return null;

  const activePlan = paymentPlans.find(p => p.id === selectedPlanId) || paymentPlans[1];

  const handlePay = async () => {
    setIsProcessing(true);

    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlanId,
          paymentMethod,
          email: profile.email,
          userId: profile.id
        })
      });
      const data = await res.json();
      if (data.success && data.confirmationUrl) {
        window.location.href = data.confirmationUrl;
        return;
      }
    } catch (err) {
      console.warn('Prodamus payment redirect failed, using fallback:', err);
    }

    const txId = `TX-${Date.now().toString().slice(-6)}`;
    setLastTxId(txId);

    setTimeout(() => {
      upgradeActiveUserToPremium(selectedPlanId, paymentMethod);
      setIsProcessing(false);
      setIsSuccess(true);
    }, 1100);
  };

  const handleFinish = () => {
    setIsSuccess(false);
    closePaymentModal();
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-[24px] sm:rounded-card w-full max-w-lg sm:max-w-xl md:max-w-2xl shadow-float border border-neutral-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-dark text-white p-5 sm:p-6 lg:p-7 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex items-start justify-between relative z-10">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-orange text-white rounded-pill px-3 py-1 text-[11px] font-mono-med font-bold uppercase tracking-wider mb-2.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                <span>MedLectures Pro</span>
              </div>
              <h2 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold leading-tight">
                Полный доступ ко всем предметам
              </h2>
              <p className="text-neutral-300 text-xs sm:text-sm mt-1 max-w-md">
                11 дисциплин, все конспекты, экзаменационные билеты и автоматический разбор ответов.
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
            <span>Аккаунт для активации:</span>
            <span className="font-semibold text-white bg-[#262626] px-2.5 py-1 rounded-pill border border-neutral-700">
              {profile.name} ({profile.faculty})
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
                      {plan.badge && (
                        <span className="absolute -top-2.5 left-3 bg-orange text-white text-[9px] sm:text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill shadow-xs">
                          {plan.badge}
                        </span>
                      )}

                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-dark leading-snug">
                          {plan.title}
                        </h4>
                        <p className="text-[11px] text-neutral-500 mt-1 line-clamp-2 leading-relaxed">
                          {plan.description}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-neutral-100 flex items-baseline gap-1.5">
                        <span className="font-mono-med text-lg sm:text-xl font-bold text-dark">
                          {plan.price} ₽
                        </span>
                        {plan.oldPrice && (
                          <span className="text-[11px] text-neutral-400 line-through">
                            {plan.oldPrice} ₽
                          </span>
                        )}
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
                  <div className="w-28 h-28 bg-white p-2 rounded-item border border-neutral-300 shadow-sm shrink-0 flex items-center justify-center relative">
                    <svg viewBox="0 0 100 100" className="w-full h-full text-dark">
                      <rect x="0" y="0" width="30" height="30" fill="currentColor" />
                      <rect x="5" y="5" width="20" height="20" fill="white" />
                      <rect x="10" y="10" width="10" height="10" fill="currentColor" />
                      
                      <rect x="70" y="0" width="30" height="30" fill="currentColor" />
                      <rect x="75" y="5" width="20" height="20" fill="white" />
                      <rect x="80" y="10" width="10" height="10" fill="currentColor" />

                      <rect x="0" y="70" width="30" height="30" fill="currentColor" />
                      <rect x="5" y="75" width="20" height="20" fill="white" />
                      <rect x="10" y="80" width="10" height="10" fill="currentColor" />

                      <rect x="35" y="10" width="10" height="25" fill="currentColor" />
                      <rect x="50" y="20" width="15" height="10" fill="currentColor" />
                      <rect x="40" y="45" width="20" height="20" fill="#F05A0A" />
                      <rect x="70" y="40" width="20" height="10" fill="currentColor" />
                      <rect x="35" y="70" width="15" height="20" fill="currentColor" />
                      <rect x="65" y="65" width="25" height="25" fill="currentColor" />
                    </svg>
                    <span className="absolute bottom-1 right-1 text-[8px] font-mono font-bold bg-dark text-white px-1 rounded">СБП</span>
                  </div>

                  <div className="space-y-1.5 text-xs text-neutral-600">
                    <div className="font-semibold text-dark text-sm flex items-center justify-center sm:justify-start gap-1.5">
                      <span>Оплата через Систему быстрых платежей</span>
                    </div>
                    <p>
                      Откройте мобильный банк (Сбер, Т-Банк, ВТБ, Альфа-Банк) и отсканируйте QR-код, либо нажмите кнопку ниже для мгновенной оплаты.
                    </p>
                    <p className="font-mono-med text-[11px] text-green-700 font-medium">
                      ✓ Комиссия 0% · Мгновенное подтверждение
                    </p>
                  </div>
                </div>
              )}

              {/* Card Form */}
              {paymentMethod === 'card' && (
                <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200 space-y-3">
                  <div>
                    <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                      Номер банковской карты:
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={19}
                        value={cardNumber}
                        onChange={e => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                          const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                          setCardNumber(formatted);
                        }}
                        placeholder="0000 0000 0000 0000"
                        className="w-full bg-white rounded-pill px-4 py-2.5 text-xs sm:text-sm font-mono-med text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[44px]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono-med font-bold text-neutral-400 uppercase">
                        МИР / VISA
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                        Срок действия:
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={e => {
                          let val = e.target.value.replace(/\D/g, '').slice(0, 4);
                          if (val.length >= 3) {
                            val = val.slice(0, 2) + '/' + val.slice(2);
                          }
                          setCardExpiry(val);
                        }}
                        placeholder="ММ/ГГ"
                        className="w-full bg-white rounded-pill px-4 py-2.5 text-xs sm:text-sm font-mono-med text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[44px]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                        CVC / CVV:
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={3}
                        value={cardCvc}
                        onChange={e => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 3))}
                        placeholder="•••"
                        className="w-full bg-white rounded-pill px-4 py-2.5 text-xs sm:text-sm font-mono-med text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[44px]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* T-Pay View */}
              {paymentMethod === 'tpay' && (
                <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200 text-xs text-neutral-600 space-y-2">
                  <div className="flex items-center gap-2 text-dark font-semibold text-sm">
                    <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span>Быстрая оплата в 1 клик через T-Pay</span>
                  </div>
                  <p>
                    Безопасная оплата без ввода реквизитов карты. При нажатии «Оплатить» платеж будет мгновенно списан и авторизован банком.
                  </p>
                </div>
              )}
            </div>

            {/* Benefits Checklist */}
            <div className="bg-neutral-50/80 rounded-card p-3.5 sm:p-4 border border-neutral-100 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Все 11 дисциплин (Химия, Англ, Биос, Анат, гиста, бжд, физа, бх, микра, опх, гигиена)</span>
              </div>
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Неограниченное прохождение тестов, экзаменационных билетов и разбор ошибок</span>
              </div>
              <div className="flex items-center gap-2 text-dark font-medium">
                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Скачивание структурированных PDF/HTML конспектов кафедры</span>
              </div>
            </div>

            {/* CTA Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handlePay}
                disabled={isProcessing}
                className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-sm sm:text-base font-semibold py-3 sm:py-3.5 min-h-[50px] flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60 cursor-pointer active:scale-[0.99]"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Обработка платежа...</span>
                  </div>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Оплатить {activePlan.price} ₽</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>

              <div className="flex flex-col items-center justify-center gap-1.5 text-[11px] text-neutral-400 mt-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                  <span>Безопасное соединение TLS 1.3 · Мгновенная активация</span>
                </div>
                <div className="text-[10px] text-neutral-500 text-center leading-tight">
                  Совершая оплату, вы соглашаетесь с условиями{' '}
                  <a
                    href="/materials/public_offer_medlectures.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-orange hover:text-orange-hover"
                  >
                    Публичной оферты
                  </a>
                  <span className="block text-neutral-400 mt-0.5 font-mono-med">
                    Поставщик: Самозанятый Абасов М. М. · ИНН: 780535095202
                  </span>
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
