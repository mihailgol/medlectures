import React from 'react';
import { GraduationCap, ShieldCheck, Lock, Mail, Building2, FileText, Phone, Send, Clock, Key } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface FooterProps {
  onOpenLegal: (tab: 'terms' | 'privacy' | 'refund') => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal }) => {
  const { navigateTo } = useApp();
  return (
    <footer className="w-full border-t border-neutral-300/60 bg-white/50 backdrop-blur-sm mt-12 sm:mt-16 text-neutral-600">
      <div className="max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6 sm:space-y-8">
        
        {/* Top Row: Brand & Description */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
          <div className="space-y-1.5 text-left">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-btn bg-dark flex items-center justify-center text-orange">
                <GraduationCap className="w-4 h-4 text-orange" />
              </div>
              <span className="font-serif-med font-bold text-base sm:text-lg text-dark">
                MedLectures
              </span>
              <span className="bg-orange/10 text-orange-dark font-mono-med text-[10px] font-bold px-2 py-0.5 rounded-pill border border-orange/25">
                PRO PORTAL
              </span>
            </div>
            <p className="text-xs text-neutral-600 max-w-md">
              Образовательный портал материалов для самоподготовки: конспекты лекций, тесты и клинические разборы для студентов медицинских вузов.
            </p>
          </div>

          {/* Payment & Security Badges */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-neutral-600">
            <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-badge border border-neutral-200">
              <Lock className="w-3.5 h-3.5 text-emerald-700" />
              <span>TLS 256-bit SSL</span>
            </div>
            <div className="flex items-center gap-2 font-mono-med text-[11px] font-bold text-dark bg-neutral-50 px-3 py-1.5 rounded-badge border border-neutral-200 flex-wrap">
              <span className="text-emerald-700">МИР</span>
              <span className="text-neutral-400">·</span>
              <span className="text-blue-700">СБП</span>
              <span className="text-neutral-400">·</span>
              <span className="text-indigo-700">Visa</span>
              <span className="text-neutral-400">·</span>
              <span className="text-amber-800">Mastercard</span>
              <span className="text-neutral-400">·</span>
              <span className="text-neutral-800">T-Pay / SberPay</span>
            </div>
          </div>
        </div>

        {/* Service Provider & Legal Requisites (Требование эквайринга: реквизиты и контакты без лишних банковских счетов) */}
        <div className="bg-neutral-50/90 rounded-card p-4 sm:p-5 border border-neutral-200/80 text-xs text-neutral-700 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 text-left">
            <div className="flex items-center gap-2 font-semibold text-dark">
              <Building2 className="w-4 h-4 text-orange-dark shrink-0" />
              <span>Сведения о поставщике услуг:</span>
            </div>
            <p className="text-neutral-800 font-semibold text-xs sm:text-sm">
              Самозанятый Абасов Магамед Мамедалиевич
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-med text-neutral-600">
              <span>ИНН: <strong className="text-dark font-bold font-mono">780535095202</strong></span>
              <span>·</span>
              <span>г. Санкт-Петербург</span>
              <span>·</span>
              <span>Спецрежим НПД (самозанятый)</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-1 text-xs font-mono-med text-neutral-600 shrink-0">
            <div className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-orange-dark shrink-0" />
              <a href="mailto:support@medlectures.ru" className="hover:text-dark text-neutral-800 font-medium hover:underline inline-flex items-center min-h-[44px] sm:min-h-0">
                support@medlectures.ru
              </a>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-orange-dark shrink-0" />
              <a href="tel:+79219002488" className="hover:text-dark text-neutral-800 font-medium hover:underline inline-flex items-center min-h-[44px] sm:min-h-0">
                +7 (921) 900-24-88
              </a>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-600">
              <Clock className="w-3 h-3 text-neutral-600 shrink-0" />
              <span>Ежедневно 10:00–20:00 МСК</span>
            </div>
          </div>
        </div>

        {/* Middle Row: Standalone Legal Links */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1 font-medium">
            <a
              href="/oferta"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  onOpenLegal('terms');
                }
              }}
              className="text-neutral-700 hover:text-orange-dark transition-colors underline-offset-4 hover:underline py-2.5 inline-flex items-center min-h-[44px]"
            >
              Публичная оферта
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  onOpenLegal('privacy');
                }
              }}
              className="text-neutral-700 hover:text-orange-dark transition-colors underline-offset-4 hover:underline py-2.5 inline-flex items-center min-h-[44px]"
            >
              Политика конфиденциальности (152-ФЗ)
            </a>
            <a
              href="/refund"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  onOpenLegal('refund');
                }
              }}
              className="text-neutral-700 hover:text-orange-dark transition-colors underline-offset-4 hover:underline py-2.5 inline-flex items-center min-h-[44px]"
            >
              Оплата и правила возврата
            </a>
            <a
              href="/contacts"
              className="text-neutral-700 hover:text-orange-dark transition-colors underline-offset-4 hover:underline py-2.5 inline-flex items-center min-h-[44px]"
            >
              О проекте и контакты
            </a>
            <a
              href="/materials/public_offer_medlectures.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-neutral-600 hover:text-dark text-[11px] underline py-2.5 min-h-[44px]"
              title="Скачать PDF оферты"
            >
              <FileText className="w-3 h-3 text-neutral-600" />
              <span>Оферта PDF</span>
            </a>
          </div>

          <div className="flex items-center gap-2 text-neutral-700 text-xs font-mono-med">
            <Send className="w-3.5 h-3.5 text-blue-600" />
            <a href="https://t.me/medlectures_support" target="_blank" rel="noopener noreferrer" className="hover:text-dark py-2.5 inline-flex items-center min-h-[44px]">
              @medlectures_support
            </a>
          </div>
        </div>

        {/* Bottom Row: Copyright, Legal Disclaimer & Admin Entrance */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-neutral-600 pt-2 font-mono-med border-t border-neutral-200/70">
          <p>© 2026 MedLectures · Самозанятый Абасов М. М. (ИНН 780535095202). Все права защищены.</p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[11px] text-neutral-600">
              Материалы портала носят исключительно информационный характер.
            </p>
            <span className="text-neutral-400">·</span>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="text-[11px] text-neutral-600 hover:text-orange-dark transition-colors cursor-pointer inline-flex items-center gap-1 font-mono-med py-2 min-h-[44px]"
              title="Вход для преподавателей и администратора (Ctrl+Shift+A)"
            >
              <Key className="w-3 h-3" />
              <span>Панель управления</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
