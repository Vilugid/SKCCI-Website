import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { fetchEvents } from '../api/events';
import {
  SKCCI_2027_CALENDAR_EVENTS,
  SKCCI_CATEGORY_META,
  SKCCI_MONTH_NAMES,
  SKCCI_MONTH_NAMES_TL,
  SkcciEvent,
  mergeFirestoreEventsIntoCalendar,
} from '../data/skcciCalendar2027';
import { TabItem } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface HomeFeaturedEventsBannerProps {
  handleTabClick: (tab: TabItem, pushHistory?: boolean) => void;
}

const BANNER_YEAR = 2027;

export default function HomeFeaturedEventsBanner({
  handleTabClick,
}: HomeFeaturedEventsBannerProps) {
  const { isTagalog } = useLanguage();
  const [monthIndex, setMonthIndex] = useState<number>(() => {
    const now = new Date();
    return now.getFullYear() === BANNER_YEAR ? now.getMonth() : 0;
  });

  const { data: firestoreEvents = [] } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
    staleTime: 1000 * 60 * 3,
  });

  const syncedEvents = useMemo(
    () => mergeFirestoreEventsIntoCalendar(SKCCI_2027_CALENDAR_EVENTS, firestoreEvents),
    [firestoreEvents]
  );

  // All distinct featured church events for the active month (plus any active current-year Firestore featured events if viewing Jan 2027)
  const monthlyFeaturedEvents = useMemo(() => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const list: SkcciEvent[] = [];
    let seenShepherds = false;

    // Include any active upcoming Firestore featured events from the current calendar month if before 2027
    if (now.getFullYear() < BANNER_YEAR && monthIndex === 0) {
      for (const ev of syncedEvents) {
        if (ev.firestoreEventId && ev.year === now.getFullYear() && ev.date >= todayIso) {
          list.push(ev);
        }
      }
    }

    for (const ev of syncedEvents) {
      if (ev.year !== BANNER_YEAR || ev.monthIndex !== monthIndex) continue;
      if (ev.isHoliday) continue;
      if (ev.isRecurringSeries) {
        if (seenShepherds) continue;
        seenShepherds = true;
      }
      list.push(ev);
    }

    return list;
  }, [syncedEvents, monthIndex]);

  const openEventsDestination = (opts?: { calDate?: string; eventId?: string; view?: 'featured' }) => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'events');
      url.searchParams.delete('eventId');
      url.searchParams.delete('event');
      url.searchParams.delete('calDate');
      url.searchParams.delete('view');

      if (opts?.eventId) {
        url.searchParams.set('eventId', opts.eventId);
        url.searchParams.set('view', 'featured');
      } else if (opts?.calDate) {
        url.searchParams.set('calDate', opts.calDate);
      }
      if (opts?.view) {
        url.searchParams.set('view', opts.view);
      }

      window.history.pushState({ tab: 'Events' }, '', url.toString());
    }
    handleTabClick('Events', false);
  };

  const monthLabel = isTagalog
    ? SKCCI_MONTH_NAMES_TL[monthIndex]
    : SKCCI_MONTH_NAMES[monthIndex];

  return (
    <section
      aria-label={isTagalog ? 'Mga Tampok na Kaganapan Ngayong Buwan' : 'Featured Events This Month'}
      className="bg-white border-b border-slate-200/80 py-10 sm:py-12"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/90 overflow-hidden bg-slate-50/40">
          {/* Editorial Navy Banner Header */}
          <div className="bg-[#0F2C59] text-white px-5 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E8C59E]">
                {isTagalog
                  ? `Mga Tampok na Kaganapan · ${monthLabel} ${BANNER_YEAR}`
                  : `Featured Events · ${monthLabel} ${BANNER_YEAR}`}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-balance">
                {isTagalog
                  ? `Mga Kaganapan sa ${monthLabel} ${BANNER_YEAR}`
                  : `What's Happening in ${monthLabel} ${BANNER_YEAR}`}
              </h2>
              <p className="text-sm text-blue-100/90 tabular-nums">
                {isTagalog
                  ? `${monthlyFeaturedEvents.length} aprubadong kaganapan ng simbahan ngayong buwan. Pumili ng kaganapan upang mag-RSVP.`
                  : `${monthlyFeaturedEvents.length} church gathering${monthlyFeaturedEvents.length === 1 ? '' : 's'} scheduled this month. Select any event to view details or RSVP.`}
              </p>
            </div>

            {/* Banner Controls: Month Prev/Next + Full Calendar CTA */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/15 p-1">
                <button
                  type="button"
                  onClick={() => setMonthIndex((prev) => Math.max(0, prev - 1))}
                  disabled={monthIndex === 0}
                  aria-label="Previous month"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="px-2.5 text-xs font-bold text-white tabular-nums min-w-[84px] text-center">
                  {monthLabel.slice(0, 3)} {BANNER_YEAR}
                </span>
                <button
                  type="button"
                  onClick={() => setMonthIndex((prev) => Math.min(11, prev + 1))}
                  disabled={monthIndex === 11}
                  aria-label="Next month"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => openEventsDestination()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#C82323] hover:bg-[#a11b1b] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <CalendarDays size={16} />
                <span>{isTagalog ? 'Tingnan ang Yearly Calendar' : 'View Yearly Calendar'}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* All Featured Events Grid for the Selected Month */}
          <div className="p-4 sm:p-6">
            {monthlyFeaturedEvents.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  {isTagalog
                    ? 'Walang naka-iskedyul na kaganapan sa buwang ito.'
                    : 'No featured church events scheduled for this month.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {monthlyFeaturedEvents.map((ev) => {
                  const catMeta = SKCCI_CATEGORY_META[ev.category];
                  const shortMonth = ev.month.slice(0, 3).toUpperCase();
                  const dayNum = String(ev.dayOfMonth).padStart(2, '0');

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() =>
                        ev.firestoreEventId
                          ? openEventsDestination({ eventId: ev.firestoreEventId })
                          : openEventsDestination({ calDate: ev.date })
                      }
                      className="group bg-white rounded-xl border border-slate-200/90 hover:border-[#0F2C59]/45 hover:shadow-sm p-3.5 text-left flex items-start gap-3 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2C59]"
                    >
                      {/* Compact Tabular Date Box */}
                      <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200/80 group-hover:border-[#0F2C59]/30 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold text-[#C82323] leading-none">
                          {shortMonth}
                        </span>
                        <span className="text-base font-extrabold text-[#0F2C59] tabular-nums leading-tight">
                          {dayNum}
                        </span>
                      </div>

                      {/* Event Info */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0F2C59] leading-snug line-clamp-2">
                            {ev.title}
                          </h3>
                          {ev.isFeatured && (
                            <Sparkles
                              size={13}
                              className="text-[#C82323] shrink-0 mt-0.5"
                              aria-label="Featured event"
                            />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
                          <span className={`inline-flex items-center gap-1 font-semibold ${catMeta.textClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${catMeta.dotClass}`} />
                            <span>{catMeta.shortLabel}</span>
                          </span>

                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="tabular-nums">
                            {ev.isRecurringSeries ? 'Every Thu' : ev.dayOfWeek.slice(0, 3)}
                          </span>

                          {ev.timeNote && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700 tabular-nums">
                                <Clock size={10} className="text-[#C82323]" />
                                {ev.timeNote}
                              </span>
                            </>
                          )}
                        </div>

                        {ev.location ? (
                          <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                            <MapPin size={10} className="text-slate-400 shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </p>
                        ) : ev.note ? (
                          <p className="text-[11px] text-slate-500 truncate">{ev.note}</p>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
