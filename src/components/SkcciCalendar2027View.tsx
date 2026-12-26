import React, { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileUp,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ChurchEvent, fetchRSVPsForEventIds, RSVP } from '../api/events';
import {
  SKCCI_2027_CALENDAR_EVENTS,
  SKCCI_CATEGORY_META,
  SKCCI_EVENT_CATEGORIES,
  SKCCI_MONTH_NAMES,
  SkcciEvent,
  SkcciEventCategory,
  mergeFirestoreEventsIntoCalendar,
  parseSkcciEventsCsv,
  parseSkcciEventsJson,
} from '../data/skcciCalendar2027';
import MiniMonthCalendar from './MiniMonthCalendar';

interface SkcciCalendar2027ViewProps {
  user: any;
  isAdmin: boolean;
  firestoreEvents: ChurchEvent[];
  firestoreRsvps: Record<string, RSVP[]>;
  selectedYear: number;
  selectedMonth: number;
  selectedDate: string | null;
  onYearChange: (year: number) => void;
  onMonthChange: (monthIndex: number) => void;
  onSelectDate: (dateStr: string | null) => void;
  pendingRsvps: Set<string>;
  onToggleRsvp: (eventId: string, isRSVPd: boolean) => Promise<void>;
  onViewFeaturedEvent: (eventId: string) => void;
}

const getLocalTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDateHeader = (dateStr: string, dayOfWeek: string) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const monthName = SKCCI_MONTH_NAMES[(m || 1) - 1] || '';
  return {
    shortMonth: monthName.slice(0, 3),
    dayNum: String(d || 1).padStart(2, '0'),
    fullLabel: `${dayOfWeek}, ${monthName} ${d}, ${y}`,
  };
};

export default function SkcciCalendar2027View({
  user,
  isAdmin,
  firestoreEvents,
  firestoreRsvps,
  selectedYear,
  selectedMonth,
  selectedDate,
  onYearChange,
  onMonthChange,
  onSelectDate,
  pendingRsvps,
  onToggleRsvp,
  onViewFeaturedEvent,
}: SkcciCalendar2027ViewProps) {
  const [customEvents, setCustomEvents] = useState<SkcciEvent[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<SkcciEventCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedDate, setHighlightedDate] = useState<string | null>(selectedDate);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const todayStr = useMemo(() => getLocalTodayIso(), []);

  // Merge official 2027 approved calendar (or admin-imported schedule) with live Firestore Featured & Past events
  const syncedEventsSource = useMemo(() => {
    const base = customEvents ?? SKCCI_2027_CALENDAR_EVENTS;
    return mergeFirestoreEventsIntoCalendar(base, firestoreEvents);
  }, [customEvents, firestoreEvents]);

  // Available years present in the synced dataset (always includes 2027)
  const availableYears = useMemo(() => {
    const years = new Set<number>([2027]);
    for (const ev of syncedEventsSource) {
      years.add(ev.year);
    }
    return Array.from(years).sort((a, b) => a - b);
  }, [syncedEventsSource]);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearchingAllYear = trimmedQuery.length > 0;

  // Base events scoped to selected year & month (or whole selected year when searching)
  const scopedBaseEvents = useMemo(() => {
    return syncedEventsSource.filter((ev) => {
      if (isSearchingAllYear) return true;
      return ev.year === selectedYear && ev.monthIndex === selectedMonth;
    });
  }, [syncedEventsSource, isSearchingAllYear, selectedYear, selectedMonth]);

  // Mini calendar always displays the selected year/month's events respecting active category filter
  const miniCalendarEvents = useMemo(() => {
    return syncedEventsSource.filter((ev) => {
      if (ev.year !== selectedYear || ev.monthIndex !== selectedMonth) return false;
      if (selectedCategory !== 'ALL' && ev.category !== selectedCategory) return false;
      return true;
    });
  }, [syncedEventsSource, selectedYear, selectedMonth, selectedCategory]);

  // Category counts for the current scope
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0 };
    for (const cat of SKCCI_EVENT_CATEGORIES) counts[cat] = 0;

    for (const ev of scopedBaseEvents) {
      if (isSearchingAllYear) {
        const hay = `${ev.title} ${ev.category} ${ev.month} ${ev.date} ${ev.dayOfWeek} ${ev.note || ''} ${ev.timeNote || ''} ${ev.location || ''}`.toLowerCase();
        if (!hay.includes(trimmedQuery)) continue;
      }
      counts.ALL += 1;
      counts[ev.category] = (counts[ev.category] || 0) + 1;
    }
    return counts;
  }, [scopedBaseEvents, isSearchingAllYear, trimmedQuery]);

  // Filtered event list for display
  const filteredEvents = useMemo(() => {
    return scopedBaseEvents.filter((ev) => {
      if (selectedCategory !== 'ALL' && ev.category !== selectedCategory) return false;
      if (!isSearchingAllYear && selectedDate && ev.date !== selectedDate) return false;
      if (isSearchingAllYear) {
        const hay = `${ev.title} ${ev.category} ${ev.month} ${ev.date} ${ev.dayOfWeek} ${ev.note || ''} ${ev.timeNote || ''} ${ev.location || ''}`.toLowerCase();
        if (!hay.includes(trimmedQuery)) return false;
      }
      return true;
    });
  }, [scopedBaseEvents, selectedCategory, selectedDate, isSearchingAllYear, trimmedQuery]);

  // Group filtered events chronologically by calendar date
  const groupedByDate = useMemo(() => {
    const groups: Array<{ date: string; dayOfWeek: string; month: string; events: SkcciEvent[] }> = [];
    const byDate = new Map<string, { date: string; dayOfWeek: string; month: string; events: SkcciEvent[] }>();

    for (const ev of filteredEvents) {
      const existing = byDate.get(ev.date);
      if (existing) {
        existing.events.push(ev);
      } else {
        const group = { date: ev.date, dayOfWeek: ev.dayOfWeek, month: ev.month, events: [ev] };
        byDate.set(ev.date, group);
        groups.push(group);
      }
    }
    return groups;
  }, [filteredEvents]);

  // Fetch RSVPs only for non-Firestore calendar events in current view (Firestore event RSVPs already live in firestoreRsvps)
  const visibleCalendarOnlyRsvpIds = useMemo(() => {
    const ids = filteredEvents
      .filter((ev) => ev.allowRsvp && !ev.firestoreEventId)
      .map((ev) => ev.id);
    return ids.slice(0, 45);
  }, [filteredEvents]);

  const visibleRsvpIdsKey = visibleCalendarOnlyRsvpIds.join(',');

  const { data: calendarRsvps = {}, isLoading: isLoadingCalendarRsvps } = useQuery({
    queryKey: ['calendar_2027_rsvps', visibleRsvpIdsKey],
    queryFn: () => fetchRSVPsForEventIds(visibleCalendarOnlyRsvpIds),
    enabled: visibleCalendarOnlyRsvpIds.length > 0,
    staleTime: 1000 * 60 * 3,
  });

  // Unified RSVP lookup across Firestore events and Yearly Calendar events
  const getRsvpsForEvent = (ev: SkcciEvent): RSVP[] => {
    if (ev.firestoreEventId && firestoreRsvps[ev.firestoreEventId]) {
      return firestoreRsvps[ev.firestoreEventId];
    }
    return calendarRsvps[ev.id] || firestoreRsvps[ev.id] || [];
  };

  // Count how many events the current user is attending in the current view
  const userAttendingInViewCount = useMemo(() => {
    if (!user) return 0;
    let count = 0;
    for (const ev of filteredEvents) {
      if (!ev.allowRsvp) continue;
      const list = getRsvpsForEvent(ev);
      const inFs = list.some((r) => r.userId === user.uid);
      const inLs =
        typeof window !== 'undefined' &&
        localStorage.getItem(`skcc_rsvp_${ev.id}_${user.uid}`) === 'true';
      if (inFs || inLs) count += 1;
    }
    return count;
  }, [user, filteredEvents, calendarRsvps, firestoreRsvps]);

  const handleMonthChange = (nextMonth: number) => {
    const clamped = Math.max(0, Math.min(11, nextMonth));
    onMonthChange(clamped);
    onSelectDate(null);
    setHighlightedDate(null);
  };

  const handleSelectDate = (dateStr: string | null) => {
    onSelectDate(dateStr);
    if (searchQuery) {
      setSearchQuery('');
    }
    if (dateStr) {
      setHighlightedDate(dateStr);
      setTimeout(() => {
        const el = document.getElementById(`skcci-day-${dateStr}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 60);
    } else {
      setHighlightedDate(null);
    }
  };

  const handleJumpToToday = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    setSearchQuery('');
    setSelectedCategory('ALL');
    if (availableYears.includes(currentYear)) {
      onYearChange(currentYear);
      onMonthChange(now.getMonth());
      onSelectDate(null);
      setHighlightedDate(todayStr);
      toast.success(`Jumped to ${SKCCI_MONTH_NAMES[now.getMonth()]} ${currentYear}`);
    } else {
      onYearChange(2027);
      onMonthChange(0);
      onSelectDate(null);
      setHighlightedDate('2027-01-01');
      toast('Showing January 2027 — SKCCI Yearly Calendar', { icon: '📅' });
    }
  };

  const handleResetFilters = () => {
    setSelectedCategory('ALL');
    setSearchQuery('');
    onSelectDate(null);
    setHighlightedDate(null);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = file.name.toLowerCase().endsWith('.json')
        ? parseSkcciEventsJson(text)
        : parseSkcciEventsCsv(text);

      if (imported.length === 0) {
        toast.error('No valid SKCCI calendar rows found in file.');
        return;
      }
      setCustomEvents(imported);
      onSelectDate(null);
      toast.success(`Loaded ${imported.length} events from ${file.name}`);
    } catch (err: any) {
      console.error('Calendar import error:', err);
      toast.error(err?.message || 'Could not parse calendar CSV/JSON file.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const hasActiveFilters =
    selectedCategory !== 'ALL' || Boolean(selectedDate) || Boolean(trimmedQuery);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Controls Surface: Year & Month Navigation, Search, Category Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 space-y-4">
        {/* Row 1: Year/Month Selectors + Search (+ Admin Import) */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            {availableYears.length > 1 && (
              <>
                <label htmlFor="skcci-year-select" className="sr-only">
                  Select calendar year
                </label>
                <select
                  id="skcci-year-select"
                  value={selectedYear}
                  onChange={(e) => {
                    onYearChange(Number(e.target.value));
                    onSelectDate(null);
                  }}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 px-3 text-sm font-bold text-[#0F2C59] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/25 focus:border-[#0F2C59] cursor-pointer"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </>
            )}

            <label htmlFor="skcci-month-select" className="sr-only">
              Select month
            </label>
            <select
              id="skcci-month-select"
              value={selectedMonth}
              onChange={(e) => handleMonthChange(Number(e.target.value))}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 px-3.5 text-sm font-bold text-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/25 focus:border-[#0F2C59] cursor-pointer"
            >
              {SKCCI_MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx}>
                  {name} {selectedYear}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim()) onSelectDate(null);
              }}
              placeholder="Search yearly events (e.g. Shepherds Institute, Lord's Supper, Homeroom, Christmas)..."
              aria-label="Search SKCCI yearly events"
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20 focus:border-[#0F2C59] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Optional Admin CSV/JSON Import */}
          {isAdmin && (
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Import CSV or JSON calendar file"
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#0F2C59] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileUp size={14} />
                <span>Import CSV/JSON</span>
              </button>
              {customEvents && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomEvents(null);
                    toast.success('Restored official SKCCI Yearly Calendar');
                  }}
                  className="inline-flex items-center gap-1 h-10 px-3 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-[#C82323] hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw size={13} />
                  <span>Reset Official</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Row 2: Quick 12-Month Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1">
          {SKCCI_MONTH_NAMES.map((name, idx) => {
            const isActive = !isSearchingAllYear && selectedMonth === idx;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  if (isSearchingAllYear) setSearchQuery('');
                  handleMonthChange(idx);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#0F2C59] text-white'
                    : 'text-slate-600 hover:text-[#0F2C59] hover:bg-slate-100'
                }`}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>

        {/* Row 3: Interactive Category Filter Buttons */}
        <div
          role="group"
          aria-label="Filter events by category"
          className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-slate-100 pb-0.5"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-[#0F2C59] text-white border-[#0F2C59]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span>All Categories</span>
            <span
              className={`tabular-nums text-[11px] ${
                selectedCategory === 'ALL' ? 'text-blue-200' : 'text-slate-400'
              }`}
            >
              {categoryCounts.ALL || 0}
            </span>
          </button>

          {SKCCI_EVENT_CATEGORIES.map((category) => {
            const meta = SKCCI_CATEGORY_META[category];
            const isActive = selectedCategory === category;
            const count = categoryCounts[category] || 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(isActive ? 'ALL' : category)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? meta.activeBgClass
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isActive ? 'bg-white' : meta.dotClass
                  }`}
                />
                <span>{meta.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    isActive ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mini Month Calendar Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <MiniMonthCalendar
            year={selectedYear}
            monthIndex={selectedMonth}
            eventsInMonth={miniCalendarEvents}
            selectedDate={selectedDate}
            todayStr={todayStr}
            onSelectDate={handleSelectDate}
            onPrevMonth={() => handleMonthChange(selectedMonth - 1)}
            onNextMonth={() => handleMonthChange(selectedMonth + 1)}
            onJumpToToday={handleJumpToToday}
          />

          {/* Compact Member RSVP Summary for Current View */}
          <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F2C59]">Your RSVP Summary</p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {user
                  ? `${userAttendingInViewCount} confirmed in ${isSearchingAllYear ? 'search results' : SKCCI_MONTH_NAMES[selectedMonth]}`
                  : 'Sign in with Google to RSVP & track attendance'}
              </p>
            </div>
            <span className="text-lg font-bold text-[#0F2C59] tabular-nums shrink-0">
              {userAttendingInViewCount}
            </span>
          </div>
        </aside>

        {/* Right / Main Event Agenda List */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Active Scope Header & Filter Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {isSearchingAllYear
                  ? `Search Results across Yearly Calendar`
                  : selectedDate
                    ? (() => {
                        const [y, m, d] = selectedDate.split('-').map(Number);
                        const wd = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
                          weekday: 'long',
                          timeZone: 'UTC',
                        });
                        return `${wd}, ${SKCCI_MONTH_NAMES[m - 1]} ${d}, ${y}`;
                      })()
                    : `${SKCCI_MONTH_NAMES[selectedMonth]} ${selectedYear} Schedule`}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Showing {filteredEvents.length} item{filteredEvents.length === 1 ? '' : 's'} across{' '}
                {groupedByDate.length} date{groupedByDate.length === 1 ? '' : 's'}
                {selectedCategory !== 'ALL' && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-slate-700">{selectedCategory}</span>
                  </>
                )}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0F2C59] bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw size={13} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {/* Empty State */}
          {groupedByDate.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center">
              <Calendar className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h3 className="text-base font-bold text-slate-900">No matching events</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {selectedDate
                  ? 'There are no scheduled SKCCI events on this specific date under the current filters.'
                  : 'Try clearing your search or choosing another category or month.'}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0F2C59] hover:bg-[#0F2C59]/90 transition-colors cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Show All {SKCCI_MONTH_NAMES[selectedMonth]} Events</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {groupedByDate.map((group) => {
                const dateMeta = formatDisplayDateHeader(group.date, group.dayOfWeek);
                const hasHolidayOnDate = group.events.some((e) => e.isHoliday);
                const isHighlighted = highlightedDate === group.date;

                return (
                  <article
                    key={group.date}
                    id={`skcci-day-${group.date}`}
                    className={`bg-white rounded-2xl border overflow-hidden transition-colors ${
                      isHighlighted
                        ? 'border-[#0F2C59] ring-2 ring-[#0F2C59]/15'
                        : 'border-slate-200/90'
                    }`}
                  >
                    {/* Date Group Header */}
                    <div
                      className={`px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 ${
                        hasHolidayOnDate
                          ? 'bg-rose-50/45 border-rose-100/80'
                          : 'bg-slate-50/80 border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
                            hasHolidayOnDate
                              ? 'bg-white border-rose-200 text-[#C82323]'
                              : 'bg-white border-slate-200 text-[#0F2C59]'
                          }`}
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wide leading-none">
                            {dateMeta.shortMonth}
                          </span>
                          <span className="text-base font-extrabold tabular-nums leading-tight">
                            {dateMeta.dayNum}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {dateMeta.fullLabel}
                          </h3>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {group.events.length === 1
                              ? '1 scheduled item'
                              : `${group.events.length} scheduled items`}
                            {hasHolidayOnDate && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-[#C82323] font-semibold">PH Holiday</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Multi-Event Scannable Rows */}
                    <div className="divide-y divide-slate-100">
                      {group.events.map((ev) => {
                        const catMeta = SKCCI_CATEGORY_META[ev.category];
                        const rsvps = getRsvpsForEvent(ev);
                        const rsvpCount = rsvps.length;
                        const isUserInFirestore = user
                          ? rsvps.some((r) => r.userId === user.uid)
                          : false;
                        const isUserInLocal =
                          Boolean(user) &&
                          typeof window !== 'undefined' &&
                          localStorage.getItem(`skcc_rsvp_${ev.id}_${user.uid}`) === 'true';
                        const userHasRSVPd = isUserInFirestore || isUserInLocal;
                        const isPending = pendingRsvps.has(ev.id);

                        return (
                          <div
                            key={ev.id}
                            className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                          >
                            {/* Left: Title + Clean Inline Metadata */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
                                  {ev.title}
                                </h4>
                                {ev.isFeatured && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F2C59]">
                                    <Sparkles size={12} className="text-[#C82323] shrink-0" />
                                    <span>Featured</span>
                                  </span>
                                )}
                              </div>

                              {/* Unboxed Metadata Line with Typographic Separators */}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                <span
                                  className={`inline-flex items-center gap-1.5 font-semibold ${catMeta.textClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${catMeta.dotClass}`} />
                                  <span>{catMeta.label}</span>
                                </span>

                                {ev.timeNote && (
                                  <>
                                    <span aria-hidden="true" className="text-slate-300">
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums">
                                      <Clock size={12} className="text-[#C82323] shrink-0" />
                                      <span>{ev.timeNote}</span>
                                    </span>
                                  </>
                                )}

                                {ev.location && (
                                  <>
                                    <span aria-hidden="true" className="text-slate-300">
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                                      <MapPin size={12} className="text-slate-400 shrink-0" />
                                      <span>{ev.location}</span>
                                    </span>
                                  </>
                                )}

                                {ev.note && (
                                  <>
                                    <span aria-hidden="true" className="text-slate-300">
                                      ·
                                    </span>
                                    <span className="text-slate-600 font-medium">{ev.note}</span>
                                  </>
                                )}

                                {ev.firestoreEventId && (
                                  <>
                                    <span aria-hidden="true" className="text-slate-300">
                                      ·
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onViewFeaturedEvent(ev.firestoreEventId!)}
                                      className="inline-flex items-center gap-0.5 font-semibold text-[#0F2C59] hover:text-[#C82323] transition-colors cursor-pointer"
                                    >
                                      <span>Event Details</span>
                                      <ArrowUpRight size={12} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Right: RSVP Status / Count & Quick Attendance Toggle */}
                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1 sm:pt-0">
                              {ev.allowRsvp ? (
                                <>
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
                                    <Users size={13} className="text-slate-400 shrink-0" />
                                    {!ev.firestoreEventId && isLoadingCalendarRsvps && rsvpCount === 0 ? (
                                      <span className="text-slate-400">Loading...</span>
                                    ) : (
                                      <span>
                                        <strong className="text-slate-800">{rsvpCount}</strong> attending
                                      </span>
                                    )}
                                  </span>

                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => onToggleRsvp(ev.id, userHasRSVPd)}
                                    className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-150 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 active:scale-[0.98] ${
                                      userHasRSVPd
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600'
                                        : 'bg-[#0F2C59] hover:bg-[#0F2C59]/90 text-white border border-[#0F2C59]'
                                    }`}
                                  >
                                    {isPending ? (
                                      <span>Saving...</span>
                                    ) : userHasRSVPd ? (
                                      <>
                                        <CheckCircle2 size={14} />
                                        <span>Attending</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus size={14} />
                                        <span>RSVP</span>
                                      </>
                                    )}
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs font-semibold text-[#C82323]/85 whitespace-nowrap">
                                  Public Holiday
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
