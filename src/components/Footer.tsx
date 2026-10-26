import React from 'react';
import { GraduationCap, ShieldCheck, Lock, Mail, Building2, FileText } from 'lucide-react';

interface FooterProps {
  onOpenLegal: (tab: 'terms' | 'privacy' | 'refund') => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal }) => {
  return (
    <footer className="w-full border-t border-neutral-300/60 bg-white/50 backdrop-blur-sm mt-12 sm:mt-16 text-neutral-500">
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
              <span className="bg-orange/10 text-orange font-mono-med text-[10px] font-bold px-2 py-0.5 rounded-pill border border-orange/20">
                PRO PORTAL
              </span>
            </div>
            <p className="text-xs text-neutral-400 max-w-md">
              Образовательный портал конспектов, клинических лекций и экзаменационных тестов для студентов медицинских вузов России.
            </p>
          </div>

          {/* Payment & Security Badges */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-neutral-400">
            <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-badge border border-neutral-200">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              <span>TLS 256-bit SSL</span>
            </div>
            <div className="flex items-center gap-2 font-mono-med text-[11px] font-bold text-dark bg-neutral-50 px-3 py-1.5 rounded-badge border border-neutral-200">
              <span className="text-emerald-700">МИР</span>
              <span className="text-neutral-300">·</span>
              <span className="text-blue-700">СБП</span>
              <span className="text-neutral-300">·</span>
              <span className="text-indigo-700">VISA</span>
              <span className="text-neutral-300">·</span>
              <span className="text-amber-700">MasterCard</span>
            </div>
          </div>
        </div>

        {/* Service Provider & Legal Requisites (Требование эквайринга) */}
        <div className="bg-neutral-50/90 rounded-card p-4 sm:p-5 border border-neutral-200/80 text-xs text-neutral-600 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 text-left">
            <div className="flex items-center gap-2 font-semibold text-dark">
              <Building2 className="w-4 h-4 text-orange shrink-0" />
              <span>Сведения о поставщике услуг:</span>
            </div>
            <p className="text-neutral-800 font-semibold text-xs sm:text-sm">
              Самозанятый Абасов Магамед Мамедалиевич
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-med text-neutral-500">
              <span>ИНН: <strong className="text-dark font-bold font-mono">780535095202</strong></span>
              <span>·</span>
              <span>г. Санкт-Петербург</span>
              <span>·</span>
              <span>Спецрежим НПД (самозанятый)</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-1.5 text-xs font-mono-med text-neutral-500 shrink-0">
            <div className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-orange shrink-0" />
              <a href="mailto:magamedabasov07@gmail.com" className="hover:text-dark text-neutral-700 font-medium hover:underline">
                magamedabasov07@gmail.com
              </a>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="text-orange hover:text-orange-hover underline text-[11px] font-medium cursor-pointer"
              >
                Договор оферты и реквизиты →
              </button>
              <a
                href="/materials/public_offer_medlectures.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-neutral-500 hover:text-dark text-[11px] underline"
                title="Скачать официальный PDF оферты"
              >
                <FileText className="w-3 h-3 text-neutral-400" />
                <span>Оферта PDF</span>
              </a>
            </div>
          </div>
        </div>

        {/* Middle Row: Legal Links */}
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-medium">
            <button
              onClick={() => onOpenLegal('terms')}
              className="text-neutral-500 hover:text-orange transition-colors underline-offset-4 hover:underline cursor-pointer"
            >
              Публичная оферта
            </button>
            <button
              onClick={() => onOpenLegal('privacy')}
              className="text-neutral-500 hover:text-orange transition-colors underline-offset-4 hover:underline cursor-pointer"
            >
              Политика конфиденциальности (152-ФЗ)
            </button>
            <button
              onClick={() => onOpenLegal('refund')}
              className="text-neutral-500 hover:text-orange transition-colors underline-offset-4 hover:underline cursor-pointer"
            >
              Оплата и правила возврата
            </button>
          </div>

          <div className="flex items-center gap-2 text-neutral-400 text-xs font-mono-med">
            <Mail className="w-3.5 h-3.5 text-orange" />
            <a href="mailto:magamedabasov07@gmail.com" className="hover:text-dark">
              magamedabasov07@gmail.com
            </a>
          </div>
        </div>

        {/* Bottom Row: Copyright & Legal Disclaimer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-neutral-400 pt-2 font-mono-med border-t border-neutral-100">
          <p>© 2026 MedLectures · Самозанятый Абасов М. М. (ИНН 780535095202). Все права защищены.</p>
          <p className="text-[10px] text-neutral-400">
            Информация на платформе предназначена исключительно для студентов и специалистов медицинского профиля.
          </p>
        </div>

      </div>
    </footer>
  );
};
