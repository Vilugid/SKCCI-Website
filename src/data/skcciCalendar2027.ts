import type { ChurchEvent } from '../api/events';

export type SkcciEventCategory =
  | 'Worship & Services'
  | 'Leadership & Training'
  | 'Fellowship & Bonding'
  | 'Outreach & Special Events'
  | 'Operations & Maintenance'
  | 'PH Holidays';

export interface SkcciEvent {
  id: string;
  year: number;
  month: string;
  monthIndex: number; // 0 (Jan) - 11 (Dec)
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  dayOfMonth: number;
  title: string;
  category: SkcciEventCategory;
  timeNote?: string;
  note?: string;
  location?: string;
  description?: string;
  coverImage?: string;
  capacity?: number;
  isRecurringSeries?: boolean;
  isFeatured?: boolean;
  firestoreEventId?: string;
  isHoliday: boolean;
  allowRsvp: boolean;
  rawEventText: string;
}

export interface SkcciCategoryMeta {
  id: SkcciEventCategory;
  label: string;
  shortLabel: string;
  dotClass: string;
  textClass: string;
  activeBgClass: string;
  subtleBgClass: string;
  borderClass: string;
}

export const SKCCI_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SKCCI_MONTH_NAMES_TL = [
  'Enero',
  'Pebrero',
  'Marso',
  'Abril',
  'Mayo',
  'Hunyo',
  'Hulyo',
  'Agosto',
  'Setyembre',
  'Oktubre',
  'Nobyembre',
  'Disyembre',
] as const;

export const SKCCI_CATEGORY_META: Record<SkcciEventCategory, SkcciCategoryMeta> = {
  'Worship & Services': {
    id: 'Worship & Services',
    label: 'Worship & Services',
    shortLabel: 'Worship',
    dotClass: 'bg-[#0F2C59]',
    textClass: 'text-[#0F2C59]',
    activeBgClass: 'bg-[#0F2C59] text-white border-[#0F2C59]',
    subtleBgClass: 'bg-blue-50/70',
    borderClass: 'border-blue-200/80',
  },
  'Leadership & Training': {
    id: 'Leadership & Training',
    label: 'Leadership & Training',
    shortLabel: 'Leadership',
    dotClass: 'bg-indigo-600',
    textClass: 'text-indigo-700',
    activeBgClass: 'bg-indigo-700 text-white border-indigo-700',
    subtleBgClass: 'bg-indigo-50/70',
    borderClass: 'border-indigo-200/80',
  },
  'Fellowship & Bonding': {
    id: 'Fellowship & Bonding',
    label: 'Fellowship & Bonding',
    shortLabel: 'Fellowship',
    dotClass: 'bg-emerald-600',
    textClass: 'text-emerald-700',
    activeBgClass: 'bg-emerald-700 text-white border-emerald-700',
    subtleBgClass: 'bg-emerald-50/70',
    borderClass: 'border-emerald-200/80',
  },
  'Outreach & Special Events': {
    id: 'Outreach & Special Events',
    label: 'Outreach & Special Events',
    shortLabel: 'Outreach & Special',
    dotClass: 'bg-amber-600',
    textClass: 'text-amber-800',
    activeBgClass: 'bg-amber-700 text-white border-amber-700',
    subtleBgClass: 'bg-amber-50/70',
    borderClass: 'border-amber-200/80',
  },
  'Operations & Maintenance': {
    id: 'Operations & Maintenance',
    label: 'Operations & Maintenance',
    shortLabel: 'Operations',
    dotClass: 'bg-slate-500',
    textClass: 'text-slate-700',
    activeBgClass: 'bg-slate-700 text-white border-slate-700',
    subtleBgClass: 'bg-slate-100/80',
    borderClass: 'border-slate-200',
  },
  'PH Holidays': {
    id: 'PH Holidays',
    label: 'PH Holidays',
    shortLabel: 'PH Holidays',
    dotClass: 'bg-[#C82323]',
    textClass: 'text-[#C82323]',
    activeBgClass: 'bg-[#C82323] text-white border-[#C82323]',
    subtleBgClass: 'bg-rose-50/80',
    borderClass: 'border-rose-200/80',
  },
};

export const SKCCI_EVENT_CATEGORIES: SkcciEventCategory[] = [
  'Worship & Services',
  'Leadership & Training',
  'Fellowship & Bonding',
  'Outreach & Special Events',
  'Operations & Maintenance',
  'PH Holidays',
];

/**
 * Approved 2027 SKCCI Yearly Calendar CSV.
 * - All items are approved (no tentative/plotting tags).
 * - General Cleaning occurs every 2 months on Saturday (Jan, Mar, May, Jul, Sep, Nov).
 * - Shepherds Institute is added automatically as a recurring weekly Thursday event starting 2027-01-07.
 */
export const SKCCI_2027_RAW_CSV = `Month,Date,Day,Event
January,2027-01-01,Friday,New Year's Day
January,2027-01-03,Sunday,Food Team Refresh
January,2027-01-10,Sunday,Lord's Supper / Gospel Seat
January,2027-01-11,Monday,Prayer & Fasting
January,2027-01-16,Saturday,Morning Prayer & Jogging and Kapehan with CG leaders / Worship Training / Aircon Cleaning
January,2027-01-17,Sunday,Baptism
January,2027-01-23,Saturday,General Cleaning (Every 2 months)
January,2027-01-24,Sunday,Homeroom
January,2027-01-30,Saturday,SKCCI Leader's Meeting (Required)
January,2027-01-31,Sunday,Afterhours
February,2027-02-06,Saturday,Chinese New Year / Church Valentine's Day Special
February,2027-02-07,Sunday,Gospel Seat
February,2027-02-13,Saturday,Morning Prayer & Jogging / Kapehan with CG Leaders
February,2027-02-14,Sunday,Lord's Supper
February,2027-02-20,Saturday,Worship Training
February,2027-02-21,Sunday,Homeroom
February,2027-02-25,Thursday,EDSA Revolution Anniversary
February,2027-02-26,Friday,Young Married Bonding
February,2027-02-27,Saturday,Young Married Bonding
February,2027-02-28,Sunday,Afterhours (1:00 pm) / Ushers Training (12:30 pm)
March,2027-03-06,Saturday,Morning Prayer & Jogging / Kapehan with CG Leaders
March,2027-03-07,Sunday,Gospel Seat
March,2027-03-10,Wednesday,Eid Ul Fitr
March,2027-03-14,Sunday,Lord's Supper / Cell Summit
March,2027-03-20,Saturday,Homeroom
March,2027-03-25,Thursday,Maundy Thursday
March,2027-03-26,Friday,Good Friday
March,2027-03-27,Saturday,Black Saturday / General Cleaning (Every 2 months)
March,2027-03-28,Sunday,Resurrection Sunday (5:30am) / Afterhours / Ushers Training (12:30 pm)
April,2027-04-03,Saturday,Morning Prayer & Jogging and Kapehan with CG Leaders / Facilities Inspection & Auditing
April,2027-04-04,Sunday,Whole Month: 2nd Sunday Service Prep / Food Team Refresh / Final Meeting re Church Outing
April,2027-04-09,Friday,Day of Valor
April,2027-04-10,Saturday,Church Outing / Water Baptism / Kananayan Bonding / MSL Midyear Update
April,2027-04-11,Sunday,Gospel Seat / Lord's Supper
April,2027-04-17,Saturday,Worship Training
April,2027-04-18,Sunday,Homeroom
April,2027-04-24,Saturday,Men's Fellowship
April,2027-04-25,Sunday,Afterhours / Ushers Training (12:30 pm)
May,2027-05-01,Saturday,Labor Day / Morning Prayer & Jogging / Kapehan
May,2027-05-02,Sunday,Gospel Seat
May,2027-05-09,Sunday,Mother's Day / Lord's Supper
May,2027-05-15,Saturday,Aircon Cleaning / Worship Training
May,2027-05-16,Sunday,Eid ul-Adha
May,2027-05-22,Saturday,Church & Family Day
May,2027-05-29,Saturday,General Cleaning (Every 2 months)
May,2027-05-30,Sunday,Afterhours / Ushers Training (12:30 pm)
June,2027-06-05,Saturday,Morning Prayer & Jogging / Kapehan
June,2027-06-06,Sunday,Gospel Seat
June,2027-06-12,Saturday,Independence Day
June,2027-06-13,Sunday,Cell Summit / Lord's Supper
June,2027-06-19,Saturday,Homeroom
June,2027-06-20,Sunday,Father's Day
June,2027-06-26,Saturday,Afterhours
June,2027-06-27,Sunday,MSL Midyear Update / Ushers Training (12:30 pm)
July,2027-07-03,Saturday,Morning Prayer & Jogging / Kapehan
July,2027-07-04,Sunday,Consolidation Materials Training
July,2027-07-11,Sunday,Food Team Refresh / Consolidation Materials Training
July,2027-07-18,Sunday,Homeroom
July,2027-07-25,Sunday,Afterhours / Ushers Training (12:30 pm)
July,2027-07-31,Saturday,General Cleaning (Every 2 months)
August,2027-08-07,Saturday,Morning Prayer & Jogging / Kapehan
August,2027-08-08,Sunday,Baptism / Gospel Seat
August,2027-08-14,Saturday,Facilities Inspection
August,2027-08-15,Sunday,Homeroom
August,2027-08-21,Saturday,Ninoy Aquino Day
August,2027-08-29,Sunday,Afterhours / Ushers Training (12:30 pm)
August,2027-08-30,Monday,National Heroes' Day
September,2027-09-04,Saturday,Morning Prayer & Jogging / Kapehan
September,2027-09-05,Sunday,Prep for church anniv / Cell Summit
September,2027-09-10,Friday,Prayer Mountain
September,2027-09-11,Saturday,Prayer Mountain
September,2027-09-12,Sunday,Gospel Seat
September,2027-09-18,Saturday,Aircon Cleaning
September,2027-09-19,Sunday,Homeroom
September,2027-09-25,Saturday,General Cleaning (Every 2 months) / Men's Fellowship
September,2027-09-26,Sunday,Afterhours / Ushers Training (12:30 pm)
October,2027-10-02,Saturday,Morning Prayer & Jogging / Kapehan
October,2027-10-10,Sunday,Gospel Seat / Food Team Refresh
October,2027-10-17,Sunday,Homeroom
October,2027-10-23,Saturday,Church Anniv Prep
October,2027-10-24,Sunday,Church Anniversary
October,2027-10-31,Sunday,Afterhours / Ushers Training
November,2027-11-01,Monday,All Saints' Day
November,2027-11-06,Saturday,Morning Prayer & Jogging / Church Planning
November,2027-11-07,Sunday,Church Planning
November,2027-11-08,Monday,Year-End Prayer & Fasting
November,2027-11-14,Sunday,Church Planning
November,2027-11-15,Monday,Anchored Taiwan Trip
November,2027-11-21,Sunday,Homeroom
November,2027-11-27,Saturday,General Cleaning (Every 2 months)
November,2027-11-28,Sunday,MSL Midyear Update / Ushers Training
November,2027-11-30,Tuesday,Bonifacio Day / Homeroom Directors Gathering
December,2027-12-04,Saturday,Morning Prayer & Jogging / Kapehan
December,2027-12-05,Sunday,Afterhours (Year-End)
December,2027-12-08,Wednesday,Immaculate Conception (Holiday)
December,2027-12-12,Sunday,SKCCI Christmas Party
December,2027-12-16,Thursday,SKCCI Simbang Gabest
December,2027-12-19,Sunday,Homeroom / Ushers Training
December,2027-12-24,Friday,Christmas Holiday
December,2027-12-25,Saturday,Christmas Day
December,2027-12-30,Thursday,Rizal Day
December,2027-12-31,Friday,New Year's Eve`;

const PH_HOLIDAY_PATTERNS = [
  /new year'?s day/i,
  /new year'?s eve/i,
  /chinese new year/i,
  /edsa revolution/i,
  /eid\s*ul/i,
  /maundy thursday/i,
  /good friday/i,
  /black saturday/i,
  /day of valor/i,
  /labor day/i,
  /independence day/i,
  /ninoy aquino day/i,
  /national heroes'? day/i,
  /all saints'? day/i,
  /bonifacio day/i,
  /immaculate conception/i,
  /christmas holiday/i,
  /christmas day/i,
  /rizal day/i,
  /\(holiday\)/i,
];

export const classifySkcciEventCategory = (title: string, description = ''): SkcciEventCategory => {
  const normalized = title.trim();

  if (PH_HOLIDAY_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return 'PH Holidays';
  }

  const lower = `${normalized} ${description}`.toLowerCase();

  // Operations & Maintenance
  if (
    lower.includes('general cleaning') ||
    lower.includes('aircon cleaning') ||
    lower.includes('facilities inspection') ||
    lower.includes('auditing') ||
    lower.includes('food team refresh') ||
    lower.includes('final meeting re') ||
    lower.includes('service prep') ||
    lower.includes('anniv prep') ||
    lower.includes('prep for church anniv')
  ) {
    return 'Operations & Maintenance';
  }

  // Leadership & Training
  if (
    lower.includes('shepherds institute') ||
    lower.includes("shepherd's institute") ||
    lower.includes('training') ||
    lower.includes("leader's meeting") ||
    lower.includes('leaders meeting') ||
    lower.includes('cell summit') ||
    lower.includes('msl midyear') ||
    lower.includes('church planning') ||
    lower.includes('directors gathering')
  ) {
    return 'Leadership & Training';
  }

  // Worship & Services
  if (
    lower.includes("lord's supper") ||
    lower.includes('prayer & fasting') ||
    lower.includes('prayer mountain') ||
    lower.includes('baptism') ||
    lower.includes('resurrection sunday') ||
    lower.includes('simbang gabest') ||
    lower.includes('worship service')
  ) {
    return 'Worship & Services';
  }

  // Outreach & Special Events
  if (
    lower.includes('gospel seat') ||
    lower.includes('church anniversary') ||
    lower.includes('christmas party') ||
    lower.includes('church outing') ||
    lower.includes('church & family day') ||
    lower.includes("mother's day") ||
    lower.includes("father's day") ||
    lower.includes("valentine's day") ||
    lower.includes('taiwan trip')
  ) {
    return 'Outreach & Special Events';
  }

  // Fellowship & Bonding
  if (
    lower.includes('morning prayer & jogging') ||
    lower.includes('kapehan') ||
    lower.includes('homeroom') ||
    lower.includes('afterhours') ||
    lower.includes('bonding') ||
    lower.includes("men's fellowship") ||
    lower.includes('fellowship') ||
    lower.includes('hiking') ||
    lower.includes('team building')
  ) {
    return 'Fellowship & Bonding';
  }

  return 'Outreach & Special Events';
};

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);

const formatTimeNote = (rawTime: string): string => {
  const cleaned = rawTime.trim().toLowerCase().replace(/\s+/g, '');
  const match = cleaned.match(/^(\d{1,2}:\d{2})(am|pm)$/);
  if (!match) return rawTime.trim();
  return `${match[1]} ${match[2]}`;
};

interface ParsedToken {
  title: string;
  timeNote?: string;
  note?: string;
}

const extractTitleAndMeta = (segment: string, inheritedNote?: string): ParsedToken => {
  let text = segment.trim();
  let timeNote: string | undefined;
  const notes: string[] = [];
  if (inheritedNote) notes.push(inheritedNote);

  // Strip any legacy "For plotting:" prefix cleanly since events are approved
  if (/^for plotting:\s*/i.test(text)) {
    text = text.replace(/^for plotting:\s*/i, '').trim();
  }

  if (/^whole month:\s*/i.test(text)) {
    notes.push('Whole Month');
    text = text.replace(/^whole month:\s*/i, '').trim();
  }

  // Extract explicit clock time like (12:30 pm), (1:00 pm), (5:30am)
  const timeMatch = text.match(/\((\d{1,2}:\d{2}\s*(?:am|pm))\)/i);
  if (timeMatch) {
    timeNote = formatTimeNote(timeMatch[1]);
    text = text.replace(timeMatch[0], '').trim();
  }

  // Extract schedule / qualifier notes in parentheses while preserving meaningful titles like (Year-End)
  const qualifierPatterns: { regex: RegExp; noteLabel?: string }[] = [
    { regex: /\(required\)/i, noteLabel: 'Required' },
    { regex: /\(holiday\)/i },
    { regex: /\((thursdays\s*-\s*whole year)\)/i },
    { regex: /\((every 2 months)\)/i, noteLabel: 'Every 2 months' },
  ];

  for (const qp of qualifierPatterns) {
    const match = text.match(qp.regex);
    if (match) {
      if (qp.noteLabel) {
        notes.push(qp.noteLabel);
      } else if (match[1]) {
        const cap = match[1].charAt(0).toUpperCase() + match[1].slice(1);
        notes.push(cap);
      }
      text = text.replace(match[0], '').trim();
    }
  }

  text = text.replace(/\s{2,}/g, ' ').replace(/[:\-–]\s*$/, '').trim();

  if (/^prep for church anniv$/i.test(text)) {
    text = 'Prep for Church Anniversary';
  }

  return {
    title: text,
    timeNote,
    note: notes.length > 0 ? notes.join(' · ') : undefined,
  };
};

const splitEventCellIntoTokens = (rawEventText: string): ParsedToken[] => {
  const results: ParsedToken[] = [];
  const trimmed = rawEventText.trim();
  if (!trimmed) return results;

  const slashSegments = trimmed.split(/\s*\/\s*/).map((s) => s.trim()).filter(Boolean);

  for (const segment of slashSegments) {
    const nestedPlotMatch = segment.match(/^(.+?)\s*\(for plotting:\s*(.+?)\)\s*$/i);
    if (nestedPlotMatch) {
      const mainTitle = nestedPlotMatch[1].trim();
      const subItems = nestedPlotMatch[2]
        .split(/\s*,\s*/)
        .map((item) => item.trim())
        .filter(Boolean);

      results.push(extractTitleAndMeta(mainTitle));
      for (const item of subItems) {
        results.push(extractTitleAndMeta(item, `With ${mainTitle}`));
      }
      continue;
    }

    const prayerJogAndKapehan = segment.match(/^(Morning Prayer & Jogging)\s+and\s+(Kapehan.*)$/i);
    if (prayerJogAndKapehan) {
      results.push(extractTitleAndMeta(prayerJogAndKapehan[1]));
      results.push(extractTitleAndMeta(prayerJogAndKapehan[2]));
      continue;
    }

    results.push(extractTitleAndMeta(segment));
  }

  return results.filter((t) => t.title.length > 0);
};

const splitCsvLine = (line: string): string[] => {
  const cols: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
};

/**
 * Generates recurring weekly Shepherds Institute events for every Thursday
 * starting on startDateStr (2027-01-07) through December 31 of that year.
 */
export const generateShepherdsInstituteThursdays = (
  startDateStr = '2027-01-07'
): SkcciEvent[] => {
  const [startYear, startMonth, startDay] = startDateStr.split('-').map(Number);
  const events: SkcciEvent[] = [];
  const cursor = new Date(Date.UTC(startYear, startMonth - 1, startDay));

  while (cursor.getUTCFullYear() === startYear) {
    const y = cursor.getUTCFullYear();
    const mIdx = cursor.getUTCMonth();
    const d = cursor.getUTCDate();
    const mm = String(mIdx + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const dateStr = `${y}-${mm}-${dd}`;

    events.push({
      id: `skcci_${y}_${mm}_${dd}_shepherds_institute`,
      year: y,
      month: SKCCI_MONTH_NAMES[mIdx],
      monthIndex: mIdx,
      date: dateStr,
      dayOfWeek: 'Thursday',
      dayOfMonth: d,
      title: 'Shepherds Institute',
      category: 'Leadership & Training',
      note: 'Recurring every Thursday',
      isRecurringSeries: true,
      isHoliday: false,
      allowRsvp: true,
      rawEventText: 'Shepherds Institute (Recurring every Thursday)',
    });

    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }

  return events;
};

const buildSkcciEventsFromRows = (
  rows: Array<{ month?: string; date: string; day?: string; event: string }>
): SkcciEvent[] => {
  const events: SkcciEvent[] = [];
  const usedIds = new Map<string, number>();

  for (const row of rows) {
    const dateStr = (row.date || '').trim();
    const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!dateMatch) continue;

    const year = Number(dateMatch[1]);
    const monthNum = Number(dateMatch[2]);
    const dayNum = Number(dateMatch[3]);
    if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) continue;

    const monthIndex = monthNum - 1;
    const month = row.month?.trim() || SKCCI_MONTH_NAMES[monthIndex];
    const utcDate = new Date(Date.UTC(year, monthIndex, dayNum));
    const computedWeekday = utcDate.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
    const dayOfWeek = row.day?.trim() || computedWeekday;
    const rawEventText = (row.event || '').trim();
    if (!rawEventText) continue;

    const tokens = splitEventCellIntoTokens(rawEventText);

    for (const token of tokens) {
      const category = classifySkcciEventCategory(token.title);
      const isHoliday = category === 'PH Holidays';
      const baseSlug = `skcci_${dateStr.replace(/-/g, '_')}_${slugify(token.title)}`;
      const seenCount = usedIds.get(baseSlug) || 0;
      usedIds.set(baseSlug, seenCount + 1);
      const id = seenCount === 0 ? baseSlug : `${baseSlug}_${seenCount + 1}`;

      events.push({
        id,
        year,
        month,
        monthIndex,
        date: dateStr,
        dayOfWeek,
        dayOfMonth: dayNum,
        title: token.title,
        category,
        timeNote: token.timeNote,
        note: token.note,
        isHoliday,
        allowRsvp: !isHoliday,
        rawEventText,
      });
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
};

/**
 * Parses CSV text with columns Month,Date,Day,Event into typed SkcciEvent records.
 */
export const parseSkcciEventsCsv = (csvText: string): SkcciEvent[] => {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const startIdx = /^month\s*,\s*date\s*,\s*day\s*,\s*event/i.test(lines[0]) ? 1 : 0;
  const rows: Array<{ month?: string; date: string; day?: string; event: string }> = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 4) continue;
    const [month, date, day, ...rest] = cols;
    const event = rest.join(', ').trim();
    rows.push({ month, date, day, event });
  }

  return buildSkcciEventsFromRows(rows);
};

/**
 * Parses JSON text (either raw {Month, Date, Day, Event} rows or pre-typed SkcciEvent[]) into SkcciEvent[].
 */
export const parseSkcciEventsJson = (jsonText: string): SkcciEvent[] => {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error('JSON calendar import must be an array of events.');
  }

  const normalizedRows: Array<{ month?: string; date: string; day?: string; event: string }> = [];
  const directEvents: SkcciEvent[] = [];

  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    if (typeof item.title === 'string' && typeof item.date === 'string' && typeof item.category === 'string') {
      const m = item.date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) continue;
      const year = Number(m[1]);
      const monthIndex = Number(m[2]) - 1;
      const dayOfMonth = Number(m[3]);
      const category = SKCCI_EVENT_CATEGORIES.includes(item.category)
        ? (item.category as SkcciEventCategory)
        : classifySkcciEventCategory(item.title);
      const isHoliday = category === 'PH Holidays';
      directEvents.push({
        id:
          typeof item.id === 'string' && item.id
            ? item.id
            : `skcci_${item.date.replace(/-/g, '_')}_${slugify(item.title)}`,
        year,
        month: item.month || SKCCI_MONTH_NAMES[monthIndex],
        monthIndex,
        date: item.date,
        dayOfWeek:
          item.dayOfWeek ||
          item.day ||
          new Date(Date.UTC(year, monthIndex, dayOfMonth)).toLocaleDateString('en-US', {
            weekday: 'long',
            timeZone: 'UTC',
          }),
        dayOfMonth,
        title: item.title.trim(),
        category,
        timeNote: typeof item.timeNote === 'string' ? item.timeNote : undefined,
        note: typeof item.note === 'string' ? item.note : undefined,
        location: typeof item.location === 'string' ? item.location : undefined,
        description: typeof item.description === 'string' ? item.description : undefined,
        isRecurringSeries: Boolean(item.isRecurringSeries),
        isFeatured: Boolean(item.isFeatured),
        isHoliday,
        allowRsvp: typeof item.allowRsvp === 'boolean' ? item.allowRsvp : !isHoliday,
        rawEventText: typeof item.rawEventText === 'string' ? item.rawEventText : item.title,
      });
    } else if (typeof (item.Event ?? item.event) === 'string' && typeof (item.Date ?? item.date) === 'string') {
      normalizedRows.push({
        month: item.Month ?? item.month,
        date: item.Date ?? item.date,
        day: item.Day ?? item.day,
        event: item.Event ?? item.event,
      });
    }
  }

  return [...directEvents, ...buildSkcciEventsFromRows(normalizedRows)].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
};

/**
 * Official approved 2027 SKCCI Yearly Calendar events including recurring Thursday Shepherds Institute
 * (starting Jan 7, 2027) and bi-monthly Saturday General Cleaning.
 */
export const SKCCI_2027_CALENDAR_EVENTS: SkcciEvent[] = [
  ...parseSkcciEventsCsv(SKCCI_2027_RAW_CSV),
  ...generateShepherdsInstituteThursdays('2027-01-07'),
].sort((a, b) => {
  const dateCmp = a.date.localeCompare(b.date);
  if (dateCmp !== 0) return dateCmp;
  // Keep PH holidays first, then regular events, then recurring weekly items cleanly ordered
  if (a.isHoliday !== b.isHoliday) return a.isHoliday ? -1 : 1;
  if (Boolean(a.isRecurringSeries) !== Boolean(b.isRecurringSeries)) {
    return a.isRecurringSeries ? 1 : -1;
  }
  return a.title.localeCompare(b.title);
});

/**
 * Parses a Firestore ChurchEvent's dateTime into local YYYY-MM-DD and formatted clock time.
 */
export const extractDateAndTimeFromChurchEvent = (
  dateTimeStr: string
): { date: string; year: number; monthIndex: number; dayOfMonth: number; dayOfWeek: string; timeNote?: string } | null => {
  if (!dateTimeStr) return null;
  const parsed = new Date(dateTimeStr);
  if (isNaN(parsed.getTime())) return null;

  const year = parsed.getFullYear();
  const monthIndex = parsed.getMonth();
  const dayOfMonth = parsed.getDate();
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(dayOfMonth).padStart(2, '0');
  const date = `${year}-${mm}-${dd}`;
  const dayOfWeek = parsed.toLocaleDateString('en-US', { weekday: 'long' });

  const hasExplicitTime = /T\d{2}:\d{2}/.test(dateTimeStr) || /\d{1,2}:\d{2}/.test(dateTimeStr);
  const timeNote = hasExplicitTime
    ? parsed
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
        .toLowerCase()
    : undefined;

  return { date, year, monthIndex, dayOfMonth, dayOfWeek, timeNote };
};

/**
 * Syncs Firestore-managed Featured & Past events (and Admin overrides/deletions of Yearly Calendar events)
 * into the Yearly Calendar dataset.
 * - Exact ID matches (`ev.id === fe.id || ev.id === fe.calendarSourceId`) apply full Admin edits
 *   (including title changes and rescheduled dates) or remove the event when `fe.deleted === true`.
 * - New Firestore events are merged by matching date + title or appended cleanly on their scheduled date.
 */
export const mergeFirestoreEventsIntoCalendar = (
  baseEvents: SkcciEvent[],
  firestoreEvents: ChurchEvent[]
): SkcciEvent[] => {
  const merged = baseEvents.map((ev) => ({ ...ev }));
  const deletedIds = new Set<string>();

  // First pass: collect tombstones for deleted built-in calendar events
  for (const fe of firestoreEvents) {
    if (!fe || !fe.id) continue;
    if (fe.deleted) {
      deletedIds.add(fe.id);
      if (fe.calendarSourceId) deletedIds.add(fe.calendarSourceId);
    }
  }

  // Filter out any soft-deleted built-in calendar events
  const activeMerged = merged.filter((ev) => !deletedIds.has(ev.id));

  for (const fe of firestoreEvents) {
    if (!fe || !fe.id || fe.deleted || !fe.dateTime) continue;
    const dt = extractDateAndTimeFromChurchEvent(fe.dateTime);
    if (!dt) continue;

    // 1. Exact ID / calendarSourceId match (Admin edited an existing Yearly Calendar event — even if date/title changed!)
    const exactIdx = activeMerged.findIndex(
      (ev) => ev.id === fe.id || (fe.calendarSourceId && ev.id === fe.calendarSourceId)
    );

    if (exactIdx >= 0) {
      const prev = activeMerged[exactIdx];
      const nextTitle = fe.title.trim() || prev.title;
      const nextCategory = classifySkcciEventCategory(nextTitle, fe.description || prev.description || '');
      activeMerged[exactIdx] = {
        ...prev,
        id: fe.id,
        firestoreEventId: fe.id,
        isFeatured: true,
        title: nextTitle,
        year: dt.year,
        month: SKCCI_MONTH_NAMES[dt.monthIndex],
        monthIndex: dt.monthIndex,
        date: dt.date,
        dayOfWeek: dt.dayOfWeek,
        dayOfMonth: dt.dayOfMonth,
        category: nextCategory,
        isHoliday: nextCategory === 'PH Holidays',
        timeNote: dt.timeNote || prev.timeNote,
        location: fe.location || prev.location,
        description: fe.description || prev.description,
        coverImage: fe.coverImage || prev.coverImage,
        capacity: fe.capacity ?? prev.capacity,
      };
      continue;
    }

    // 2. Fallback date + title match for separately created Firestore events covering the same date/title
    const normalizedTitle = fe.title.trim().toLowerCase();
    const existingIdx = activeMerged.findIndex(
      (ev) =>
        ev.date === dt.date &&
        (ev.title.trim().toLowerCase() === normalizedTitle ||
          ev.title.trim().toLowerCase().includes(normalizedTitle) ||
          normalizedTitle.includes(ev.title.trim().toLowerCase()))
    );

    if (existingIdx >= 0) {
      activeMerged[existingIdx] = {
        ...activeMerged[existingIdx],
        id: fe.id,
        firestoreEventId: fe.id,
        isFeatured: true,
        title: fe.title.trim() || activeMerged[existingIdx].title,
        timeNote: dt.timeNote || activeMerged[existingIdx].timeNote,
        location: fe.location || activeMerged[existingIdx].location,
        description: fe.description || activeMerged[existingIdx].description,
        coverImage: fe.coverImage || activeMerged[existingIdx].coverImage,
        capacity: fe.capacity,
      };
    } else {
      const category = classifySkcciEventCategory(fe.title, fe.description);
      activeMerged.push({
        id: fe.id,
        year: dt.year,
        month: SKCCI_MONTH_NAMES[dt.monthIndex],
        monthIndex: dt.monthIndex,
        date: dt.date,
        dayOfWeek: dt.dayOfWeek,
        dayOfMonth: dt.dayOfMonth,
        title: fe.title,
        category,
        timeNote: dt.timeNote,
        location: fe.location || undefined,
        description: fe.description || undefined,
        coverImage: fe.coverImage || undefined,
        capacity: fe.capacity,
        isFeatured: true,
        firestoreEventId: fe.id,
        isHoliday: category === 'PH Holidays',
        allowRsvp: true,
        rawEventText: fe.title,
      });
    }
  }

  return activeMerged.sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) return a.isFeatured ? -1 : 1;
    if (a.isHoliday !== b.isHoliday) return a.isHoliday ? -1 : 1;
    if (Boolean(a.isRecurringSeries) !== Boolean(b.isRecurringSeries)) {
      return a.isRecurringSeries ? 1 : -1;
    }
    return a.title.localeCompare(b.title);
  });
};

/**
 * Converts a Yearly Calendar SkcciEvent into a ChurchEvent-compatible object
 * for unified display in Upcoming Gatherings & Services, Admin editing, and Sharing.
 */
export const skcciEventToChurchEvent = (ev: SkcciEvent): ChurchEvent => {
  const defaultTime = ev.timeNote || '09:30 am';
  const match = defaultTime.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
  let hours = 9;
  let minutes = 30;
  if (match) {
    hours = Number(match[1]);
    minutes = Number(match[2]);
    const meridiem = match[3].toLowerCase();
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
  }
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');

  return {
    id: ev.id,
    title: ev.title,
    description:
      ev.description ||
      `${ev.category} gathering on ${ev.dayOfWeek}, ${ev.month} ${ev.dayOfMonth}, ${ev.year}.${ev.note ? ` (${ev.note})` : ''}`,
    dateTime: `${ev.date}T${hh}:${mm}`,
    location: ev.location || 'SKCC Hall',
    capacity: ev.capacity || 200,
    coverImage: ev.coverImage || '',
    isRecurring: Boolean(ev.isRecurringSeries),
    calendarSourceId: ev.id.startsWith('skcci_') ? ev.id : undefined,
  };
};
