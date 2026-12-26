import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import {
  SkcciEvent,
  SKCCI_CATEGORY_META,
  SKCCI_MONTH_NAMES,
} from '../data/skcciCalendar2027';

interface MiniMonthCalendarProps {
  year: number;
  monthIndex: number; // 0 - 11
  eventsInMonth: SkcciEvent[];
  selectedDate: string | null;
  todayStr: string;
  onSelectDate: (dateStr: string | null) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToToday: () => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export default function MiniMonthCalendar({
  year,
  monthIndex,
  eventsInMonth,
  selectedDate,
  todayStr,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onJumpToToday,
}: MiniMonthCalendarProps) {
  const eventsByDate = useMemo(() => {
    const map = new Map<string, SkcciEvent[]>();
    for (const ev of eventsInMonth) {
      const existing = map.get(ev.date);
      if (existing) {
        existing.push(ev);
      } else {
        map.set(ev.date, [ev]);
      }
    }
    return map;
  }, [eventsInMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const cells: Array<{ day: number | null; dateStr: string | null }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(monthIndex + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, dateStr: `${year}-${mm}-${dd}` });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateStr: null });
    }
    return cells;
  }, [year, monthIndex]);

  const monthStats = useMemo(() => {
    const uniqueDates = eventsByDate.size;
    const holidayCount = eventsInMonth.filter((e) => e.isHoliday).length;
    const churchEventCount = eventsInMonth.length - holidayCount;
    return { uniqueDates, holidayCount, churchEventCount };
  }, [eventsByDate, eventsInMonth]);

  const isFirstMonth = monthIndex === 0;
  const isLastMonth = monthIndex === 11;

  return (
    <section
      aria-label={`${SKCCI_MONTH_NAMES[monthIndex]} ${year} mini calendar`}
      className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5"
    >
      {/* Top Month Navigation Bar */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#0F2C59] tracking-tight tabular-nums truncate">
            {SKCCI_MONTH_NAMES[monthIndex]} {year}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {monthStats.churchEventCount} event{monthStats.churchEventCount === 1 ? '' : 's'}
            {monthStats.holidayCount > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-[#C82323] font-medium">
                  {monthStats.holidayCount} PH holiday{monthStats.holidayCount === 1 ? '' : 's'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrevMonth}
            disabled={isFirstMonth}
            aria-label="Previous month"
            title="Previous Month"
            className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0F2C59] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            disabled={isLastMonth}
            aria-label="Next month"
            title="Next Month"
            className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0F2C59] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Quick Action Row: Jump to Today + Clear Selected Date */}
      <div className="flex items-center justify-between gap-2 mb-3.5 pb-3 border-b border-slate-100">
        <button
          type="button"
          onClick={onJumpToToday}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0F2C59] bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <CalendarIcon size={13} />
          <span>Jump to Today</span>
        </button>

        {selectedDate ? (
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#C82323] hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw size={12} />
            <span>Show All Month</span>
          </button>
        ) : (
          <span className="text-[11px] text-slate-400 font-medium truncate">
            Tap a date to filter
          </span>
        )}
      </div>

      {/* Weekday Header Row (Sun–Sat) */}
      <div className="grid grid-cols-7 gap-1 mb-1.5">
        {WEEKDAY_HEADERS.map((weekday, idx) => (
          <div
            key={weekday}
            className={`text-center text-[11px] font-semibold py-1 ${
              idx === 0 ? 'text-[#C82323]/80' : 'text-slate-500'
            }`}
          >
            {weekday}
          </div>
        ))}
      </div>

      {/* 7-Column Calendar Grid */}
      <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`${SKCCI_MONTH_NAMES[monthIndex]} ${year} days`}>
        {calendarCells.map((cell, idx) => {
          if (!cell.day || !cell.dateStr) {
            return <div key={`empty-${idx}`} className="min-h-[44px]" aria-hidden="true" />;
          }

          const dayEvents = eventsByDate.get(cell.dateStr) || [];
          const hasEvents = dayEvents.length > 0;
          const hasHoliday = dayEvents.some((e) => e.isHoliday);
          const hasChurchEvents = dayEvents.some((e) => !e.isHoliday);
          const isSelected = selectedDate === cell.dateStr;
          const isToday = todayStr === cell.dateStr;

          // Unique categories on this day for crisp dots (up to 3)
          const uniqueCategories = Array.from(new Set(dayEvents.map((e) => e.category))).slice(0, 3);
          const tooltipText = hasEvents
            ? `${SKCCI_MONTH_NAMES[monthIndex]} ${cell.day}: ${dayEvents.map((e) => e.title).join(' · ')}`
            : `${SKCCI_MONTH_NAMES[monthIndex]} ${cell.day}, ${year}`;

          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => onSelectDate(isSelected ? null : cell.dateStr)}
              title={tooltipText}
              aria-label={tooltipText}
              aria-pressed={isSelected}
              className={`relative min-h-[46px] rounded-xl flex flex-col items-center justify-between py-1.5 px-1 border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2C59] focus-visible:ring-offset-1 ${
                isSelected
                  ? 'bg-[#0F2C59] text-white border-[#0F2C59] shadow-xs'
                  : hasHoliday
                    ? 'bg-rose-50/80 text-[#C82323] border-rose-200/80 hover:bg-rose-100/70'
                    : hasChurchEvents
                      ? 'bg-slate-50/90 text-slate-900 border-slate-200/80 hover:border-[#0F2C59]/40 hover:bg-blue-50/40'
                      : 'bg-white text-slate-500 border-transparent hover:bg-slate-50 hover:text-slate-800'
              } ${isToday && !isSelected ? 'ring-2 ring-[#C82323]/60' : ''}`}
            >
              {/* Multi-event count micro-indicator */}
              {dayEvents.length > 1 && (
                <span
                  className={`absolute top-0.5 right-1 text-[9px] font-bold leading-none tabular-nums ${
                    isSelected ? 'text-blue-200' : hasHoliday ? 'text-[#C82323]/80' : 'text-[#0F2C59]/75'
                  }`}
                >
                  {dayEvents.length}
                </span>
              )}

              {/* Day Numeral */}
              <span
                className={`text-xs font-bold tabular-nums leading-none mt-0.5 ${
                  isSelected
                    ? 'text-white'
                    : hasHoliday
                      ? 'text-[#C82323]'
                      : hasEvents
                        ? 'text-slate-900'
                        : 'text-slate-500'
                }`}
              >
                {cell.day}
              </span>

              {/* Category Indicator Dots */}
              <div className="flex items-center justify-center gap-0.5 h-2 mt-1">
                {uniqueCategories.map((cat) => (
                  <span
                    key={cat}
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white/90' : SKCCI_CATEGORY_META[cat].dotClass
                    }`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Concise Legend */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#0F2C59]" />
          <span>Worship</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-indigo-600" />
          <span>Leadership</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
          <span>Fellowship</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-600" />
          <span>Outreach</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-500" />
          <span>Operations</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#C82323] font-medium">
          <span className="w-2 h-2 rounded-full bg-[#C82323]" />
          <span>PH Holiday</span>
        </span>
      </div>
    </section>
  );
}
