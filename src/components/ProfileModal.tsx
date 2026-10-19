import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, 
  User, 
  Award, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Sliders
} from 'lucide-react';

export const ProfileModal: React.FC = () => {
  const { profile, isProfileOpen, setIsProfileOpen, toggleStrictLocking, disciplines } = useApp();

  if (!isProfileOpen) return null;

  const completedCount = Object.keys(profile.completedQuizzes).length;
  const passedCount = Object.values(profile.completedQuizzes).filter(r => r.passed).length;
  const averageScore = completedCount > 0
    ? Math.round(
        Object.values(profile.completedQuizzes).reduce((acc, r) => acc + r.percentage, 0) / completedCount
      )
    : 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-card w-full max-w-lg sm:max-w-xl md:max-w-2xl shadow-float max-h-[90vh] overflow-y-auto border border-neutral-200">
        {/* Header */}
        <div className="p-5 sm:p-6 lg:p-7 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-btn bg-dark flex items-center justify-center text-orange font-mono-med font-bold text-lg sm:text-xl shrink-0">
              {profile.name.charAt(0)}
            </div>
            <div>
              <h2 className="font-serif-med text-xl sm:text-2xl font-bold text-dark leading-tight">
                {profile.name}
              </h2>
              <p className="font-mono-med text-[11px] sm:text-xs text-neutral-400 uppercase tracking-wider mt-0.5">
                {profile.faculty}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsProfileOpen(false)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 lg:p-7 space-y-5 sm:space-y-6">
          {/* Metrics Tiles */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
              <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-orange block">
                {passedCount}
              </span>
              <span className="font-mono-med text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mt-1 block">
                Сдано тестов
              </span>
            </div>

            <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
              <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-dark block">
                {averageScore}%
              </span>
              <span className="font-mono-med text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mt-1 block">
                Средний балл
              </span>
            </div>

            <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
              <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-dark block">
                {profile.viewedNotes.length}
              </span>
              <span className="font-mono-med text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mt-1 block">
                Конспектов
              </span>
            </div>
          </div>

          {/* Academic Info */}
          <div className="bg-neutral-50 rounded-item p-4 sm:p-5 border border-neutral-100 text-xs sm:text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-neutral-500">Курс:</span>
              <span className="font-semibold text-dark">{profile.course} курс</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Группа:</span>
              <span className="font-semibold text-dark">{profile.group}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Статус аккаунта:</span>
              <span className="text-green-600 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> Студент (Активен)
              </span>
            </div>
          </div>

          {/* Section 5 Option: Strict Locking Mode */}
          <div className="bg-neutral-50 rounded-item p-4 border border-neutral-100 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-xs sm:text-sm text-dark block">
                  Последовательная блокировка (Раздел 5 ТЗ)
                </span>
                <span className="text-[11px] text-neutral-500 block leading-snug mt-0.5">
                  Тест открывается только после чтения конспекта; следующая лекция — после сдачи теста.
                </span>
              </div>

              <button
                onClick={toggleStrictLocking}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  profile.strictLocking ? 'bg-orange' : 'bg-neutral-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    profile.strictLocking ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Notifications */}
          {profile.notifications && profile.notifications.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark flex items-center justify-between">
                <span>Уведомления деканата:</span>
                <span className="text-[10px] text-orange lowercase">{profile.notifications.length} новых</span>
              </h4>
              <div className="space-y-1.5 max-h-36 sm:max-h-52 overflow-y-auto">
                {profile.notifications.map(n => (
                  <div key={n.id} className="p-2.5 rounded-btn bg-neutral-50 border border-neutral-100 flex items-start gap-2.5 text-xs">
                    <span className="w-2 h-2 rounded-full bg-orange mt-1.5 shrink-0" />
                    <div>
                      <p className="font-medium text-dark leading-snug">{n.title}</p>
                      <span className="font-mono-med text-[10px] text-neutral-400 mt-0.5 block">{n.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* History of Completed Quizzes */}
          <div className="space-y-2.5">
            <h4 className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark">
              История тестирований:
            </h4>

            {completedCount > 0 ? (
              <div className="space-y-2 max-h-48 sm:max-h-64 overflow-y-auto pr-1">
                {Object.entries(profile.completedQuizzes).map(([quizId, result]) => (
                  <div
                    key={quizId}
                    className="p-3 rounded-btn bg-neutral-50 border border-neutral-100 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-medium text-dark block">
                        {quizId.replace('quiz-', '').toUpperCase()}
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        {new Date(result.timestamp).toLocaleDateString('ru-RU')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-med font-bold text-xs ${
                          result.passed ? 'text-green-600' : 'text-red-500'
                        }`}
                      >
                        {result.percentage}% ({result.score}/{result.maxScore})
                      </span>
                      {result.passed && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-400 italic">Пока нет завершенных тестов</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-100 text-right bg-neutral-50 rounded-b-card">
          <button
            onClick={() => setIsProfileOpen(false)}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium py-2 px-5 min-h-[40px]"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
