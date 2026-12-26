import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  HeartHandshake,
  Laptop,
  MapPin,
  ScrollText,
  Users,
} from 'lucide-react';
import { TabItem } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ANNUAL_ACADEMIC_CALENDAR,
  SHEPHERDS_PROSPECTUS_PDF_URL,
  SHEPHERDS_SEMESTERS,
  ShepherdsSemester,
} from '../data/shepherdsInstituteData';

interface ShepherdsInstituteProps {
  handleTabClick?: (tab: TabItem) => void;
}

export default function ShepherdsInstitute({ handleTabClick }: ShepherdsInstituteProps) {
  const { isTagalog } = useLanguage();
  const [activeSemesterId, setActiveSemesterId] = useState<'SI1' | 'SI2' | 'SI3'>('SI1');
  const [formatFilter, setFormatFilter] = useState<'all' | 'online' | 'lab'>('all');

  const activeSemester: ShepherdsSemester =
    SHEPHERDS_SEMESTERS.find((s) => s.id === activeSemesterId) || SHEPHERDS_SEMESTERS[0];

  const filteredModules = activeSemester.modules.filter((mod) => {
    if (formatFilter === 'online') return !mod.isInPersonLab;
    if (formatFilter === 'lab') return mod.isInPersonLab;
    return true;
  });

  const handleOpenWeeklySchedule = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'events');
      url.searchParams.set('calDate', '2027-01-07');
      url.searchParams.delete('view');
      url.searchParams.delete('eventId');
      url.searchParams.delete('event');
      window.history.pushState({ tab: 'Events' }, '', url.toString());
    }
    handleTabClick?.('Events');
  };

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Left-Aligned Header (Matches Formal Education layout) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gray-200/80 pb-6 text-left">
          <div>
            <p className="text-xs font-semibold text-[#C82323] mb-2 tracking-wide">
              {isTagalog
                ? 'Mas Malalim na Pagsasanay sa Doktrina at Pamumuno'
                : 'Advanced Pastoral & Leadership Development'}
            </p>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2C59] font-serif tracking-tight text-balance">
              {isTagalog ? "Shepherds' Institute (SI)" : "Shepherds' Institute (SI)"}
            </h1>

            <p className="mt-2 text-base sm:text-lg text-gray-600 font-medium">
              {isTagalog
                ? '3-Semestre na Pagsasanay sa Doktrina ng Simbahan · Wayne Grudem Systematic Theology'
                : "3-Semester Church Doctrine Training · Integrated with Wayne Grudem's Systematic Theology"}
            </p>

            <p className="mt-1 text-sm text-gray-500 max-w-2xl">
              {isTagalog
                ? 'Komprehensibong 36-module na programa (SI1, SI2, SI3) para sa mga umuusbong at naordenang lider na naghahangad ng matibay na doktrina at tapat na pagpapastol.'
                : 'Comprehensive 36-module ministerial track (SI1, SI2, SI3) equipping emerging and ordained leaders with sound doctrine, pastoral care, and generational multiplication.'}
            </p>
          </div>

          {/* Right Summary Block (Mirrors Formal Education's top-right directory card) */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white border border-gray-200 rounded-2xl py-3 px-4 text-left">
              <div className="text-xs text-gray-500 font-medium">
                {isTagalog ? 'Balangkas ng Kurikulum' : 'Curriculum Structure'}
              </div>
              <div className="text-base sm:text-lg font-bold text-[#0F2C59] mt-0.5 tabular-nums">
                {isTagalog ? '3 Semestre · 36 Modules' : '3 Semesters · 36 Modules'}
              </div>
              <div className="text-xs text-gray-500 mt-0.5 tabular-nums">
                57 Grudem Chapters · 12-Month Rhythm
              </div>
            </div>
          </div>
        </div>

        {/* Hero Split Overview Card (Mirrors Formal Education's 12-column Overview Card) */}
        <section
          aria-label="Shepherds' Institute Overview"
          className="bg-white rounded-3xl border border-gray-200/90 overflow-hidden text-left"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Side: Curricular Purpose, Scripture Anchor & Actions */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-bold tracking-wider uppercase text-[#C82323]">
                  {isTagalog ? 'Layunin ng Kurikulum' : 'Curricular Purpose'}
                </p>

                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2C59] font-serif mt-2.5 leading-tight text-balance">
                  {isTagalog
                    ? 'Paghubog ng mga Pastol na May Matibay na Doktrina at Mapagbantay na Puso'
                    : 'Shepherding with Doctrinal Fidelity, Pastoral Vigilance & Multiplication'}
                </h2>

                <p className="text-sm sm:text-base text-gray-600 mt-3 leading-relaxed">
                  {isTagalog
                    ? 'Ang Shepherds’ Institute ay nagsisilbing mas malalim na pagsasanay sa ministeryo kasunod ng pundasyong edukasyon sa pamumuno. Pinagsasama nito ang pastoral formation at ang Systematic Theology ni Wayne Grudem (57 kabanata sa 7 dibisyong teolohiko) upang ihanda ang mga lider sa tapat na pag-aalaga at pagpaparami ng kawan sa ilalim ni Cristo, ang Punong Pastol.'
                    : "The Shepherds' Institute serves as the advanced ministerial track following foundational leadership education. Integrating pastoral formation with Wayne Grudem's Systematic Theology (57 chapters across 7 theological divisions), it equips emerging and ordained leaders to shepherd with doctrinal fidelity, pastoral vigilance, and generational multiplication under Christ, the Chief Shepherd."}
                </p>

                {/* Primary Actions */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={SHEPHERDS_PROSPECTUS_PDF_URL}
                    download="Shepherds_Institute_Curriculum_Prospectus.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C82323] hover:bg-[#a11b1b] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download size={16} />
                    <span>
                      {isTagalog
                        ? 'I-download ang Prospectus (PDF)'
                        : 'Download Curriculum Prospectus (PDF)'}
                    </span>
                  </a>

                  {handleTabClick && (
                    <button
                      type="button"
                      onClick={handleOpenWeeklySchedule}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-[#0F2C59] border border-gray-200 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CalendarDays size={16} />
                      <span>
                        {isTagalog ? 'Tingnan sa Yearly Calendar' : 'View on Yearly Calendar'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Scripture Anchor Box (Matches Formal Education's Scripture Card) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAFAFA] border border-gray-200/90">
                <p className="text-xs sm:text-sm font-serif italic text-gray-700 leading-relaxed">
                  {isTagalog
                    ? '“Alagaan ninyo ang kawan ng DIYOS na ipinagkatiwala sa inyo... at ang mga bagay na narinig mo sa akin sa harap ng maraming saksi ay ipagkatiwala mo sa mga taong tapat na makapagtuturo rin sa iba.”'
                    : '“Be shepherds of God’s flock that is under your care... And the things you have heard me say in the presence of many witnesses entrust to reliable people who will also be qualified to teach others.”'}
                </p>
                <p className="text-xs font-bold text-[#C82323] mt-2 tracking-wider uppercase">
                  — 1 Peter 5:1–4 · 2 Timothy 2:2
                </p>
              </div>
            </div>

            {/* Right Side: Training Schedule, Hybrid Delivery & Weekly Learning Cycle */}
            <div className="lg:col-span-5 bg-[#0F2C59] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold tracking-wider uppercase text-[#E8C59E]">
                    {isTagalog ? 'Iskedyul at Daloy ng Pagsasanay' : 'Training Schedule & Hybrid Delivery'}
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold font-serif mt-1.5 leading-snug">
                    {isTagalog ? 'Tuwing Huwebes ng Gabi' : 'Every Thursday Night'}
                  </h3>
                  <p className="text-sm font-semibold text-blue-100 mt-1 flex items-center gap-2 tabular-nums">
                    <Clock size={15} className="text-[#E8C59E] shrink-0" />
                    <span>7:00 PM – 8:30 PM (90-Minute Session)</span>
                  </p>
                </div>

                {/* Hybrid Monthly Venue Rhythm */}
                <div className="space-y-3 pt-4 border-t border-white/15">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-200">
                    {isTagalog ? 'Hybrid na Buwanang Ritmo' : 'Hybrid Monthly Venue Rhythm'}
                  </h4>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Laptop size={16} className="text-[#E8C59E] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">Weeks 1, 2 &amp; 3 — Live Online</p>
                        <p className="text-xs text-blue-100/85 leading-relaxed mt-0.5">
                          Expository lecture, systematic theology breakdown, doctrine discussion, and Scripture memory recitation.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <MapPin size={16} className="text-[#E8C59E] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">Week 4 — In-Person Lab</p>
                        <p className="text-xs text-blue-100/85 leading-relaxed mt-0.5">
                          Face-to-face pastoral case studies, ministry practicum, fellowship, and corporate intercession.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4-Part Grudem Weekly Learning Cycle */}
                <div className="space-y-2.5 pt-4 border-t border-white/15">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-200">
                    {isTagalog ? '4-Bahaging Grudem Learning Cycle' : '90-Minute 4-Part Grudem Cycle'}
                  </h4>

                  <ol className="space-y-2 text-xs text-blue-100/90 leading-relaxed tabular-nums">
                    <li className="flex items-baseline justify-between gap-3">
                      <span>
                        <strong className="text-white">1. Reading &amp; Exegesis:</strong> Assigned Grudem chapters &amp; Scripture.
                      </span>
                      <span className="font-bold text-[#E8C59E] shrink-0">45m</span>
                    </li>
                    <li className="flex items-baseline justify-between gap-3">
                      <span>
                        <strong className="text-white">2. Personal &amp; Pastoral Application:</strong> Case studies &amp; heart reflection.
                      </span>
                      <span className="font-bold text-[#E8C59E] shrink-0">30m</span>
                    </li>
                    <li className="flex items-baseline justify-between gap-3">
                      <span>
                        <strong className="text-white">3. Scripture Memory &amp; 4. Doxology:</strong> Recitation, corporate prayer &amp; closing historic hymn.
                      </span>
                      <span className="font-bold text-[#E8C59E] shrink-0">15m</span>
                    </li>
                  </ol>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-blue-200 tabular-nums">
                <span>9 Online + 3 In-Person Labs per Semester</span>
                <span className="font-semibold text-white">SI1 · SI2 · SI3</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Semester Track Overview Cards (Interactive Selector) */}
        <section aria-label="Three Semester Overview" className="space-y-4 text-left">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-[#0F2C59] font-serif">
                {isTagalog
                  ? 'Tatlong Semestre ng Pagsasanay (SI1, SI2, SI3)'
                  : 'Three-Semester Doctrine Track (SI1, SI2, SI3)'}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                {isTagalog
                  ? 'Pumili ng semestre sa ibaba upang makita ang kumpletong 12-module syllabus.'
                  : 'Select a semester below to explore its complete 12-module syllabus, Grudem alignment, and Scripture memory plan.'}
              </p>
            </div>
            <p className="text-xs font-medium text-gray-500 tabular-nums">
              36 Modules Total · 9 In-Person Labs · 27 Online Sessions
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {SHEPHERDS_SEMESTERS.map((sem) => {
              const isSelected = sem.id === activeSemesterId;
              return (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => {
                    setActiveSemesterId(sem.id);
                    setFormatFilter('all');
                  }}
                  aria-pressed={isSelected}
                  className={`text-left rounded-3xl p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2C59] ${
                    isSelected
                      ? 'bg-[#0F2C59] text-white border-[#0F2C59] shadow-md'
                      : 'bg-white text-gray-900 border-gray-200 hover:border-[#0F2C59]/45 hover:shadow-sm'
                  }`}
                >
                  <div>
                    <div
                      className={`flex items-center justify-between gap-2 text-xs font-semibold tabular-nums ${
                        isSelected ? 'text-[#E8C59E]' : 'text-[#C82323]'
                      }`}
                    >
                      <span>
                        {isTagalog ? sem.semesterLabelTl : sem.semesterLabel} · {sem.id}
                      </span>
                      <span className={isSelected ? 'text-blue-200' : 'text-gray-500'}>
                        {sem.calendarMonths}
                      </span>
                    </div>

                    <h3
                      className={`text-xl font-bold font-serif mt-2 leading-snug ${
                        isSelected ? 'text-white' : 'text-[#0F2C59]'
                      }`}
                    >
                      {isTagalog ? sem.fullTitleTl : sem.fullTitle}
                    </h3>

                    <p
                      className={`text-xs mt-2 leading-relaxed ${
                        isSelected ? 'text-blue-100/90' : 'text-gray-600'
                      }`}
                    >
                      {sem.grudemScopeShort}
                    </p>
                  </div>

                  <div
                    className={`mt-5 pt-4 border-t space-y-2 text-xs ${
                      isSelected ? 'border-white/15 text-blue-100' : 'border-gray-100 text-gray-600'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <BookOpen
                        size={14}
                        className={`shrink-0 mt-0.5 ${isSelected ? 'text-[#E8C59E]' : 'text-[#0F2C59]'}`}
                      />
                      <span>
                        <strong className={isSelected ? 'text-white' : 'text-gray-800'}>Anchor:</strong>{' '}
                        {sem.anchorScripture}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Award
                        size={14}
                        className={`shrink-0 mt-0.5 ${isSelected ? 'text-[#E8C59E]' : 'text-[#C82323]'}`}
                      />
                      <span>
                        <strong className={isSelected ? 'text-white' : 'text-gray-800'}>
                          Deliverable:
                        </strong>{' '}
                        {sem.graduationDeliverable}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Interactive 12-Module Syllabus Explorer for Selected Semester */}
        <section
          aria-label={`${activeSemester.phaseLabel} Module Syllabus`}
          className="bg-white rounded-3xl border border-gray-200/90 overflow-hidden text-left"
        >
          <div className="p-6 sm:p-8 border-b border-gray-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#C82323] tabular-nums">
                {activeSemester.phaseLabel} · {activeSemester.moduleCountLabel} · {activeSemester.cohortDuration}
              </div>
              <h2 className="text-2xl font-bold text-[#0F2C59] font-serif leading-snug">
                {activeSemester.fullTitle}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600">
                {activeSemester.grudemScopeLong} ·{' '}
                <span className="font-semibold text-gray-800">
                  Anchor: {activeSemester.anchorScripture}
                </span>
              </p>
            </div>

            {/* Interactive Format Filter Control */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100 self-start lg:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setFormatFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  formatFilter === 'all'
                    ? 'bg-white text-[#0F2C59] shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All Modules (12)
              </button>
              <button
                type="button"
                onClick={() => setFormatFilter('online')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  formatFilter === 'online'
                    ? 'bg-white text-[#0F2C59] shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Online (9)
              </button>
              <button
                type="button"
                onClick={() => setFormatFilter('lab')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  formatFilter === 'lab'
                    ? 'bg-white text-[#C82323] shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                In-Person Labs (3)
              </button>
            </div>
          </div>

          {/* Desktop & Tablet Curriculum Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/90 border-b border-gray-200/80 text-xs font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 pl-8 pr-4 w-14">#</th>
                  <th className="py-3.5 px-4 w-[24%]">Core Pastoral Theme</th>
                  <th className="py-3.5 px-4">Grudem Systematic Theology Alignment</th>
                  <th className="py-3.5 px-4 w-[18%]">Scripture Memory</th>
                  <th className="py-3.5 pl-4 pr-8 w-[14%] text-right">Format</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredModules.map((mod) => (
                  <tr
                    key={`${activeSemester.id}-${mod.num}`}
                    className={`transition-colors ${
                      mod.isInPersonLab ? 'bg-slate-50/70 hover:bg-slate-100/60' : 'hover:bg-gray-50/70'
                    }`}
                  >
                    <td className="py-4 pl-8 pr-4 font-bold text-[#0F2C59] tabular-nums align-top">
                      {mod.num}
                    </td>
                    <td className="py-4 px-4 font-bold text-gray-900 align-top leading-snug">
                      {mod.theme}
                    </td>
                    <td className="py-4 px-4 text-gray-600 align-top leading-relaxed">
                      {mod.grudemAlignment}
                    </td>
                    <td className="py-4 px-4 text-gray-700 font-medium align-top tabular-nums">
                      {mod.scriptureMemory}
                    </td>
                    <td className="py-4 pl-4 pr-8 text-right align-top whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          mod.isInPersonLab ? 'text-[#C82323]' : 'text-[#0F2C59]'
                        }`}
                      >
                        {mod.format}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Module List */}
          <div className="md:hidden divide-y divide-gray-100">
            {filteredModules.map((mod) => (
              <div
                key={`${activeSemester.id}-mobile-${mod.num}`}
                className={`p-5 space-y-2 ${mod.isInPersonLab ? 'bg-slate-50/70' : 'bg-white'}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-bold text-[#0F2C59]">Module {mod.num}</span>
                  <span
                    className={`font-bold ${
                      mod.isInPersonLab ? 'text-[#C82323]' : 'text-gray-600'
                    }`}
                  >
                    {mod.format}
                  </span>
                </div>
                <h3 className="text-base font-bold text-gray-900 leading-snug">{mod.theme}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{mod.grudemAlignment}</p>
                <p className="text-xs text-gray-700 pt-1">
                  <span className="font-semibold text-gray-500">Scripture Memory:</span>{' '}
                  <span className="font-semibold">{mod.scriptureMemory}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Graduation Deliverables & Annual 12-Month Academic & Sabbatical Calendar */}
        <section
          aria-label="Progression and Annual Calendar"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left"
        >
          {/* Left 5 Cols: Curriculum Progression & Graduation Deliverables */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#C82323]">
                {isTagalog ? 'Mga Kinakailangan sa Pagtatapos' : 'Graduation Deliverables'}
              </p>
              <h2 className="text-2xl font-bold text-[#0F2C59] font-serif mt-2">
                {isTagalog ? 'Pag-usad ng Kurikulum' : 'Curriculum Progression'}
              </h2>
              <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                {isTagalog
                  ? 'Bawat semestre ay may konkretong pastoral output upang matiyak na ang doktrina ay naisasabuhay sa ministeryo.'
                  : 'Each 12-week semester culminates in a tangible pastoral deliverable that bridges theological study with local church ministry.'}
              </p>

              <div className="mt-6 divide-y divide-gray-100">
                {SHEPHERDS_SEMESTERS.map((sem) => (
                  <div key={`deliv-${sem.id}`} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="font-bold text-[#0F2C59]">
                        {sem.id} — {sem.shortTitle}
                      </span>
                      <span className="text-gray-500">{sem.calendarMonths}</span>
                    </div>
                    <p className="text-xs text-gray-500">{sem.grudemScopeShort}</p>
                    <div className="flex items-start gap-2 pt-1 text-sm text-gray-800 font-medium">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{sem.graduationDeliverable}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-gray-100 text-xs text-gray-500 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-medium text-gray-700">
                <ScrollText size={14} className="text-[#C82323]" />
                <span>Complete 5-Page Syllabus &amp; Rubric</span>
              </span>
              <a
                href={SHEPHERDS_PROSPECTUS_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#0F2C59] hover:text-[#C82323] transition-colors whitespace-nowrap"
              >
                Open PDF &rarr;
              </a>
            </div>
          </div>

          {/* Right 7 Cols: Annual 12-Month Academic & Sabbatical Calendar */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-gray-100">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#C82323]">
                  {isTagalog ? '12-Buwang Akademikong Kalendaryo' : 'Annual Academic Rhythm'}
                </p>
                <h2 className="text-2xl font-bold text-[#0F2C59] font-serif mt-1.5">
                  {isTagalog
                    ? '12-Buwang Kalendaryo at Sabbatical'
                    : 'Annual 12-Month Academic & Sabbatical Calendar'}
                </h2>
              </div>
              <span className="text-xs font-medium text-gray-500 tabular-nums">
                36 Coursework Weeks · 8 Sabbatical Weeks · 4 Culmination Weeks
              </span>
            </div>

            <div className="mt-4 divide-y divide-gray-100">
              {ANNUAL_ACADEMIC_CALENDAR.map((item) => {
                const isSabbatical = item.type === 'sabbatical';
                const isCulmination = item.type === 'culmination';

                return (
                  <div
                    key={item.block}
                    className={`py-4 px-3 -mx-3 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start ${
                      isCulmination
                        ? 'bg-emerald-50/50'
                        : isSabbatical
                          ? 'bg-slate-50/80'
                          : ''
                    }`}
                  >
                    <div className="sm:col-span-3 tabular-nums">
                      <div className="text-sm font-bold text-[#0F2C59]">{item.block}</div>
                      <div
                        className={`text-xs font-semibold mt-0.5 ${
                          isCulmination
                            ? 'text-emerald-700'
                            : isSabbatical
                              ? 'text-[#0F2C59]'
                              : 'text-gray-500'
                        }`}
                      >
                        {item.duration}
                      </div>
                    </div>

                    <div className="sm:col-span-9 space-y-1">
                      <h3
                        className={`text-sm font-bold ${
                          isSabbatical ? 'italic text-[#0F2C59]' : 'text-gray-900'
                        }`}
                      >
                        {item.focus}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                        {item.rhythms}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Enrollment & Pastoral Guidance Section (Mirrors Formal Education's bottom card) */}
        <section className="bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8 lg:p-10 text-left">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C82323] mb-3">
              <HeartHandshake size={15} />
              <span>
                {isTagalog ? 'PAGLAHOK AT PASTORAL NA GABAY' : 'COHORT ENROLLMENT & PASTORAL GUIDANCE'}
              </span>
            </p>

            <h3 className="text-xl sm:text-2xl font-bold text-[#0F2C59] font-serif mb-3">
              {isTagalog
                ? 'Handa Ka Bang Lumalim sa Sistematikong Teolohiya at Pagpapastol?'
                : "Ready to Join the Next Shepherds' Institute Cohort?"}
            </h3>

            <p className="text-sm sm:text-base text-gray-600 leading-relaxed mb-6">
              {isTagalog
                ? 'Ang Shepherds’ Institute ay bukas para sa mga aktibong cell leader, ministry worker, at tinawag na lingkod na nakatapos ng pundasyong pagsasanay sa pamumuno ng SAVIOR-KING Commission Church International. Makipag-ugnayan sa ating mga pastor upang makasali sa susunod na Thursday evening cohort.'
                : "The Shepherds' Institute is open to emerging leaders, cell shepherds, and ordained workers who have completed foundational leadership training at SAVIOR-KING Commission Church International. Connect with our pastoral team to enlist for the upcoming Thursday evening cohort or explore accredited seminary pathways."}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href={SHEPHERDS_PROSPECTUS_PDF_URL}
                download="Shepherds_Institute_Curriculum_Prospectus.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#C82323] hover:text-[#a11b1b] transition-colors cursor-pointer"
              >
                <Download size={16} />
                <span>{isTagalog ? 'I-download ang PDF Prospectus' : 'Download Full PDF Prospectus'}</span>
                <ArrowRight size={14} />
              </a>

              {handleTabClick && (
                <button
                  type="button"
                  onClick={() => handleTabClick('Formal Education')}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0F2C59] hover:text-[#C82323] transition-colors cursor-pointer"
                >
                  <GraduationCap size={16} />
                  <span>{isTagalog ? 'Tingnan ang Formal Education' : 'Explore Formal Education'}</span>
                  <ArrowRight size={14} />
                </button>
              )}

              {handleTabClick && (
                <button
                  type="button"
                  onClick={() => handleTabClick('Leader Tools')}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-600 hover:text-[#C82323] transition-colors cursor-pointer"
                >
                  <Users size={16} />
                  <span>{isTagalog ? 'Buksan ang Leader Tools' : 'Open Leader Tools'}</span>
                  <ArrowRight size={14} />
                </button>
              )}

              {handleTabClick && (
                <button
                  type="button"
                  onClick={handleOpenWeeklySchedule}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-600 hover:text-[#C82323] transition-colors cursor-pointer"
                >
                  <Calendar size={16} />
                  <span>{isTagalog ? 'Iskedyul tuwing Huwebes' : 'Thursday Schedule in Events'}</span>
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
