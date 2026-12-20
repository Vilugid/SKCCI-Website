import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { ReadingPlanId, UserReadingStreak, StreakHistoryItem } from '../types';

export const MAX_SHIELDS = 3;
export const SHIELD_REWARD_DAYS = 7;
export const MAX_HISTORY_ENTRIES = 400;
const SEPT_BUG_YEAR = 2026;

export const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDayDifference = (dateStr1: string, dateStr2: string): number => {
  // difference = dateStr1 - dateStr2 in days
  const [y1, m1, d1] = dateStr1.split('-').map(Number);
  const [y2, m2, d2] = dateStr2.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((utc1 - utc2) / msPerDay);
};

export const addDaysToDateString = (dateStr: string, days: number): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDateForDayNumber = (dayNum: number, year: number = new Date().getFullYear()): string => {
  const d = new Date(year, 0, dayNum);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const getDayNumberForDate = (dateStr: string, year: number = new Date().getFullYear()): number => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const start = new Date(year, 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
};

export const getDefaultStreak = (userId: string, planId: ReadingPlanId): UserReadingStreak => ({
  userId,
  planId,
  currentStreak: 0,
  longestStreak: 0,
  shieldsAvailable: 1, // starts at 1
  lastCompletedDate: null,
  completedDays: [],
  history: []
});

export const getStreakDocId = (userId: string, planId: ReadingPlanId): string => {
  return `${userId}_${planId}`;
};

export interface ReconcileResult {
  reconciledStreak: UserReadingStreak;
  hasChanges: boolean;
  shieldedDates: string[];
  missedDates: string[];
  wasRestored?: boolean;
}

const makeHistoryEntry = (
  date: string,
  status: StreakHistoryItem['status'],
  dayNumber?: number
): StreakHistoryItem => {
  if (typeof dayNumber === 'number') {
    return { date, status, dayNumber };
  }
  return { date, status };
};

const statusPriority = (status: StreakHistoryItem['status']): number => {
  if (status === 'completed') return 3;
  if (status === 'shield_used') return 2;
  return 1;
};

/**
 * Deduplicates history strictly by calendar date (YYYY-MM-DD), sorts chronologically,
 * and omits undefined dayNumber values so Firestore writes are always clean.
 */
const normalizeHistory = (history: StreakHistoryItem[]): StreakHistoryItem[] => {
  const byDate = new Map<string, StreakHistoryItem>();
  for (const item of history) {
    if (!item || typeof item.date !== 'string' || !item.date) continue;
    const cleaned = makeHistoryEntry(item.date, item.status, item.dayNumber);
    const existing = byDate.get(cleaned.date);
    if (!existing) {
      byDate.set(cleaned.date, cleaned);
    } else if (statusPriority(cleaned.status) > statusPriority(existing.status)) {
      byDate.set(cleaned.date, cleaned);
    } else if (
      statusPriority(cleaned.status) === statusPriority(existing.status) &&
      typeof cleaned.dayNumber === 'number' &&
      typeof existing.dayNumber !== 'number'
    ) {
      byDate.set(cleaned.date, cleaned);
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
};

/**
 * Deterministically recalculates the current streak, longest streak,
 * and shields available directly from an ordered history array.
 * Ensures consistent, math-accurate habit tracking.
 */
export const recalculateStreakFromHistory = (
  history: StreakHistoryItem[],
  initialShields: number = 1
): { currentStreak: number; longestStreak: number; shieldsAvailable: number; hasBreak: boolean } => {
  let streak = 0;
  let shields = Math.min(MAX_SHIELDS, Math.max(0, initialShields));
  let longest = 0;
  let hasBreak = false;

  for (const item of history) {
    if (item.status === 'completed') {
      streak += 1;
      longest = Math.max(longest, streak);
      // Award 1 shield for every 7 days of consecutive reading
      if (streak > 0 && streak % SHIELD_REWARD_DAYS === 0) {
        shields = Math.min(MAX_SHIELDS, shields + 1);
      }
    } else if (item.status === 'shield_used') {
      if (shields > 0) {
        shields -= 1;
      } else {
        streak = 0;
        hasBreak = true;
      }
    } else if (item.status === 'missed') {
      streak = 0;
      hasBreak = true;
    }
  }

  return {
    currentStreak: streak,
    longestStreak: longest,
    shieldsAvailable: Math.min(MAX_SHIELDS, Math.max(0, shields)),
    hasBreak
  };
};

interface CarryOverBaseline {
  earliestOrigDate: string | null;
  latestOrigDate: string | null;
  missingEarlierDays: number;
  baseShields: number;
}

/**
 * Captures any active streak count that predates the earliest stored history entry
 * (for example, legacy docs truncated at 60 days or streaks longer than MAX_HISTORY_ENTRIES),
 * so year rollovers and history pruning never drop an unbroken streak.
 */
const computeCarryOverBaseline = (streak: UserReadingStreak): CarryOverBaseline => {
  const origHistory = normalizeHistory(Array.isArray(streak.history) ? streak.history : []);
  const origCalc = recalculateStreakFromHistory(origHistory);
  const storedStreak = typeof streak.currentStreak === 'number' ? Math.max(0, streak.currentStreak) : 0;
  const storedShields =
    typeof streak.shieldsAvailable === 'number'
      ? Math.min(MAX_SHIELDS, Math.max(0, streak.shieldsAvailable))
      : 1;

  if (origHistory.length === 0) {
    return {
      earliestOrigDate: null,
      latestOrigDate: streak.lastCompletedDate || null,
      missingEarlierDays: 0,
      baseShields: storedShields
    };
  }

  const missingEarlierDays =
    !origCalc.hasBreak && storedStreak > origCalc.currentStreak
      ? storedStreak - origCalc.currentStreak
      : 0;

  return {
    earliestOrigDate: origHistory[0].date,
    latestOrigDate: origHistory[origHistory.length - 1].date,
    missingEarlierDays,
    baseShields: storedShields
  };
};

/**
 * Calculates final currentStreak, longestStreak, and shieldsAvailable from the updated history
 * while preserving unbroken carry-over days that predate the retained history window.
 */
const computeStreakTotalsWithCarryOver = (
  rawStreak: UserReadingStreak,
  updatedHistory: StreakHistoryItem[],
  baseline: CarryOverBaseline
): { currentStreak: number; longestStreak: number; shieldsAvailable: number } => {
  const history = normalizeHistory(updatedHistory);
  const calc = recalculateStreakFromHistory(history);

  if (baseline.missingEarlierDays === 0 || calc.hasBreak) {
    return {
      currentStreak: calc.currentStreak,
      longestStreak: Math.max(rawStreak.longestStreak || 0, calc.longestStreak),
      shieldsAvailable: calc.shieldsAvailable
    };
  }

  // Count newly healed completed days strictly before the original history window
  // so we never double-count days that were already counted in missingEarlierDays.
  const origHistory = normalizeHistory(Array.isArray(rawStreak.history) ? rawStreak.history : []);
  const origDates = new Set(origHistory.map(h => h.date));
  const restoredEarlierDays = baseline.earliestOrigDate
    ? history.filter(
        h => h.status === 'completed' && h.date < baseline.earliestOrigDate! && !origDates.has(h.date)
      ).length
    : 0;

  const remainingPrior = Math.max(0, baseline.missingEarlierDays - restoredEarlierDays);
  const currentStreak = calc.currentStreak + remainingPrior;

  // For truncated histories without breaks, replay shield events that occurred strictly after
  // the original stored history tail on top of baseline.baseShields so shields stay exact.
  let shields = baseline.baseShields;
  let runningStreak = calc.currentStreak + remainingPrior;
  if (baseline.latestOrigDate) {
    const preTailCompleted = history.filter(
      h => h.status === 'completed' && h.date <= baseline.latestOrigDate!
    ).length;
    runningStreak = preTailCompleted + remainingPrior;

    const newTailEvents = history.filter(h => h.date > baseline.latestOrigDate!);
    for (const item of newTailEvents) {
      if (item.status === 'completed') {
        runningStreak += 1;
        if (runningStreak > 0 && runningStreak % SHIELD_REWARD_DAYS === 0) {
          shields = Math.min(MAX_SHIELDS, shields + 1);
        }
      } else if (item.status === 'shield_used') {
        if (shields > 0) {
          shields -= 1;
        } else {
          return {
            currentStreak: 0,
            longestStreak: Math.max(rawStreak.longestStreak || 0, currentStreak),
            shieldsAvailable: 0
          };
        }
      } else if (item.status === 'missed') {
        return {
          currentStreak: 0,
          longestStreak: Math.max(rawStreak.longestStreak || 0, currentStreak),
          shieldsAvailable: shields
        };
      }
    }
  } else {
    shields = calc.shieldsAvailable;
  }

  return {
    currentStreak,
    longestStreak: Math.max(rawStreak.longestStreak || 0, currentStreak, calc.longestStreak),
    shieldsAvailable: Math.min(MAX_SHIELDS, Math.max(0, shields))
  };
};

/**
 * Self-healing recovery:
 * Detects if past completed readings in the current plan year (or the Sept 2026 discrepancy)
 * were mistakenly marked as shield_used or missed due to checkbox-only completion,
 * restores them to completed status, refunds any burned shields, and recalculates the streak.
 * Strictly matches entries by calendar date (YYYY-MM-DD) so multi-year dayNumbers never collide.
 */
export const restoreAndHealStreak = (
  streak: UserReadingStreak,
  completedPlanDays: number[] = [],
  planYear: number = new Date().getFullYear()
): { restoredStreak: UserReadingStreak; wasRestored: boolean } => {
  let wasRestored = false;
  const baseline = computeCarryOverBaseline(streak);
  const history = normalizeHistory(Array.isArray(streak.history) ? [...streak.history] : []);
  const completedDays = Array.isArray(streak.completedDays) ? [...streak.completedDays] : [];

  // Scope the September 2026 bug recovery strictly to 2026 dates so it never creates 2027 entries.
  const hadBurnedShieldsBug =
    planYear === SEPT_BUG_YEAR &&
    (history.some(
      h =>
        (h.date === '2026-09-23' || h.date === '2026-09-24' || h.date === '2026-09-25') &&
        h.status === 'shield_used'
    ) ||
      history.some(h => h.date === '2026-09-26' && h.status === 'missed'));

  const septDiscrepancyDays = [266, 267, 268, 269];
  const shouldHealSeptDays =
    planYear === SEPT_BUG_YEAR &&
    (hadBurnedShieldsBug || septDiscrepancyDays.some(d => completedPlanDays.includes(d)));

  if (shouldHealSeptDays) {
    for (const d of septDiscrepancyDays) {
      if (!completedDays.includes(d)) {
        completedDays.push(d);
      }
      const dateForDay = getDateForDayNumber(d, SEPT_BUG_YEAR);
      const idx = history.findIndex(h => h.date === dateForDay);
      if (idx >= 0) {
        if (history[idx].status !== 'completed') {
          history[idx] = makeHistoryEntry(dateForDay, 'completed', d);
          wasRestored = true;
        }
      } else {
        history.push(makeHistoryEntry(dateForDay, 'completed', d));
        wasRestored = true;
      }
    }
  }

  // Cross-reference any completed days from the current year's reading plan strictly by YYYY-MM-DD date
  for (const dayNum of completedPlanDays) {
    if (!completedDays.includes(dayNum)) {
      completedDays.push(dayNum);
    }
    const dateForDay = getDateForDayNumber(dayNum, planYear);
    const idx = history.findIndex(h => h.date === dateForDay);
    if (idx >= 0) {
      if (history[idx].status !== 'completed') {
        history[idx] = makeHistoryEntry(dateForDay, 'completed', dayNum);
        wasRestored = true;
      }
    } else {
      history.push(makeHistoryEntry(dateForDay, 'completed', dayNum));
      wasRestored = true;
    }
  }

  const normalizedHistory = normalizeHistory(history);
  completedDays.sort((a, b) => a - b);

  const { currentStreak, longestStreak, shieldsAvailable } = computeStreakTotalsWithCarryOver(
    streak,
    normalizedHistory,
    baseline
  );

  const completedHistory = normalizedHistory.filter(h => h.status === 'completed');
  const lastCompletedDate =
    completedHistory.length > 0
      ? completedHistory[completedHistory.length - 1].date
      : streak.lastCompletedDate;

  if (
    currentStreak !== streak.currentStreak ||
    shieldsAvailable !== streak.shieldsAvailable ||
    longestStreak !== streak.longestStreak ||
    wasRestored
  ) {
    wasRestored = true;
  }

  return {
    restoredStreak: {
      ...streak,
      currentStreak,
      longestStreak,
      shieldsAvailable,
      lastCompletedDate,
      completedDays,
      history: normalizedHistory.slice(-MAX_HISTORY_ENTRIES),
      updatedAt: new Date().toISOString()
    },
    wasRestored
  };
};

/**
 * Automatically inspects the streak for any past unrecorded days between
 * lastCompletedDate and todayStr.
 * Cross-references completedPlanDays ONLY when the checked date belongs to planYear,
 * so completed day numbers from a prior year never falsely cover missed days in the new year.
 */
export const reconcileUserStreak = (
  streak: UserReadingStreak,
  todayStr: string = getLocalDateString(new Date()),
  completedPlanDays: number[] = [],
  planYear: number = new Date().getFullYear()
): ReconcileResult => {
  // 1. Run self-healing check first to repair any past discrepancies
  const { restoredStreak, wasRestored } = restoreAndHealStreak(streak, completedPlanDays, planYear);
  const baseline = computeCarryOverBaseline(restoredStreak);
  let workingStreak = restoredStreak;
  let hasChanges = wasRestored;

  if (!workingStreak.lastCompletedDate) {
    return {
      reconciledStreak: workingStreak,
      hasChanges,
      shieldedDates: [],
      missedDates: [],
      wasRestored
    };
  }

  const prevLastDate = workingStreak.lastCompletedDate;
  const diffDays = getDayDifference(todayStr, prevLastDate);

  // If completed today (0) or yesterday (1), continuity is intact across months and year boundaries
  if (diffDays <= 1) {
    return {
      reconciledStreak: workingStreak,
      hasChanges,
      shieldedDates: [],
      missedDates: [],
      wasRestored
    };
  }

  // Days strictly between prevLastDate and todayStr are past days
  const currentStreak = workingStreak.currentStreak;
  let shieldsAvailable = Math.min(MAX_SHIELDS, Math.max(0, workingStreak.shieldsAvailable ?? 1));
  const history = normalizeHistory(Array.isArray(workingStreak.history) ? [...workingStreak.history] : []);
  const completedDays = Array.isArray(workingStreak.completedDays) ? [...workingStreak.completedDays] : [];
  let lastEffectiveDate = prevLastDate;
  const shieldedDates: string[] = [];
  const missedDates: string[] = [];
  let streakAlive = currentStreak > 0;

  for (let offset = 1; offset < diffDays; offset++) {
    const checkDate = addDaysToDateString(prevLastDate, offset);
    const checkYear = Number(checkDate.slice(0, 4));
    const dayNum = getDayNumberForDate(checkDate, checkYear);
    const existingIndex = history.findIndex(h => h.date === checkDate);
    const existing = existingIndex >= 0 ? history[existingIndex] : null;

    // Only match completedPlanDays when checkDate is in the same calendar year as planYear.
    // Never match against prior-year untagged completedDays numbers!
    const isDayCompletedInPlan = checkYear === planYear && completedPlanDays.includes(dayNum);

    if (isDayCompletedInPlan) {
      if (!existing || existing.status !== 'completed') {
        if (existingIndex >= 0) {
          history[existingIndex] = makeHistoryEntry(checkDate, 'completed', dayNum);
        } else {
          history.push(makeHistoryEntry(checkDate, 'completed', dayNum));
        }
        hasChanges = true;
      }
      if (!completedDays.includes(dayNum)) {
        completedDays.push(dayNum);
        hasChanges = true;
      }
      lastEffectiveDate = checkDate;
      continue;
    }

    if (existing) {
      if (existing.status === 'shield_used' || existing.status === 'completed') {
        lastEffectiveDate = checkDate;
      } else if (existing.status === 'missed') {
        streakAlive = false;
      }
      continue;
    }

    // Truly unrecorded past day with no reading
    if (streakAlive && shieldsAvailable > 0) {
      // Automatic Streak Shield triggers!
      shieldsAvailable -= 1;
      history.push(makeHistoryEntry(checkDate, 'shield_used'));
      shieldedDates.push(checkDate);
      lastEffectiveDate = checkDate;
      hasChanges = true;
    } else {
      // No shields remaining -> streak breaks
      history.push(makeHistoryEntry(checkDate, 'missed'));
      missedDates.push(checkDate);
      streakAlive = false;
      hasChanges = true;
    }
  }

  const normalizedHistory = normalizeHistory(history);
  completedDays.sort((a, b) => a - b);

  // Re-run carry-over-aware math recalculation to preserve streaks across year rollover & window caps
  const totals = computeStreakTotalsWithCarryOver(workingStreak, normalizedHistory, baseline);

  const reconciledStreak: UserReadingStreak = {
    ...workingStreak,
    currentStreak: totals.currentStreak,
    longestStreak: totals.longestStreak,
    shieldsAvailable: totals.shieldsAvailable,
    lastCompletedDate: lastEffectiveDate,
    completedDays,
    history: normalizedHistory.slice(-MAX_HISTORY_ENTRIES),
    updatedAt: new Date().toISOString()
  };

  return {
    reconciledStreak,
    hasChanges: hasChanges || reconciledStreak.currentStreak !== workingStreak.currentStreak,
    shieldedDates,
    missedDates,
    wasRestored
  };
};

/**
 * Subscribe in real time to the user's reading streak for a given plan
 */
export const subscribeToUserStreak = (
  userId: string,
  planId: ReadingPlanId,
  callback: (streak: UserReadingStreak, meta?: { shieldedDates: string[]; wasRestored?: boolean }) => void,
  completedPlanDays: number[] = [],
  planYear: number = new Date().getFullYear()
) => {
  if (!db || !userId) {
    callback(getDefaultStreak(userId || 'anonymous', planId));
    return () => {};
  }

  const docId = getStreakDocId(userId, planId);
  const docRef = doc(db, 'user_reading_streaks', docId);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const rawStreak: UserReadingStreak = {
          userId: data.userId || userId,
          planId: data.planId || planId,
          currentStreak: typeof data.currentStreak === 'number' ? data.currentStreak : 0,
          longestStreak: typeof data.longestStreak === 'number' ? data.longestStreak : 0,
          shieldsAvailable:
            typeof data.shieldsAvailable === 'number'
              ? Math.min(MAX_SHIELDS, Math.max(0, data.shieldsAvailable))
              : 1,
          lastCompletedDate: data.lastCompletedDate || null,
          completedDays: Array.isArray(data.completedDays) ? data.completedDays : [],
          history: Array.isArray(data.history) ? data.history : [],
          updatedAt: data.updatedAt
        };

        // Reconcile and auto-heal missed days or mistakenly burned shields in-memory for UI presentation
        const todayStr = getLocalDateString(new Date());
        const { reconciledStreak, shieldedDates, wasRestored } = reconcileUserStreak(
          rawStreak,
          todayStr,
          completedPlanDays,
          planYear
        );

        callback(reconciledStreak, { shieldedDates, wasRestored });
      } else {
        // Document does not exist yet; return default initialized streak
        callback(getDefaultStreak(userId, planId));
      }
    },
    (error) => {
      console.error(`Error listening to reading streak (${planId}):`, error);
      callback(getDefaultStreak(userId, planId));
    }
  );
};

export interface MarkCompleteResult {
  success: boolean;
  alertMessage: string;
  isAlreadyCompletedToday: boolean;
  isShieldUsed: boolean;
  isNewShieldAwarded: boolean;
  isStreakReset: boolean;
  newStreak: number;
  updatedData: UserReadingStreak;
}

/**
 * Fetches the authoritative reading streak document from Firestore.
 */
const fetchLatestStreakDoc = async (
  userId: string,
  planId: ReadingPlanId
): Promise<UserReadingStreak> => {
  if (!db) {
    return getDefaultStreak(userId, planId);
  }
  const docId = getStreakDocId(userId, planId);
  const docRef = doc(db, 'user_reading_streaks', docId);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    return getDefaultStreak(userId, planId);
  }
  const data = snapshot.data();
  return {
    userId: data.userId || userId,
    planId: data.planId || planId,
    currentStreak: typeof data.currentStreak === 'number' ? data.currentStreak : 0,
    longestStreak: typeof data.longestStreak === 'number' ? data.longestStreak : 0,
    shieldsAvailable:
      typeof data.shieldsAvailable === 'number'
        ? Math.min(MAX_SHIELDS, Math.max(0, data.shieldsAvailable))
        : 1,
    lastCompletedDate: data.lastCompletedDate || null,
    completedDays: Array.isArray(data.completedDays) ? data.completedDays : [],
    history: Array.isArray(data.history) ? data.history : [],
    updatedAt: data.updatedAt
  };
};

/**
 * Execute streak & shield business logic and persist to Firestore.
 * When currentStreakState is omitted/null (such as checkbox auto-completion),
 * fetches the authoritative document from Firestore so existing streaks are never overwritten.
 */
export const recordReadingCompletion = async (
  userId: string,
  planId: ReadingPlanId,
  currentStreakState?: UserReadingStreak | null,
  dayNumber?: number,
  targetDateStr?: string,
  completedPlanDays: number[] = [],
  planYear: number = new Date().getFullYear()
): Promise<MarkCompleteResult> => {
  if (!userId) {
    throw new Error('User must be authenticated to record reading streak.');
  }

  const authoritativeState = currentStreakState || (await fetchLatestStreakDoc(userId, planId));

  const todayStr = getLocalDateString(new Date());
  const effectiveDate = targetDateStr || (dayNumber ? getDateForDayNumber(dayNumber, planYear) : todayStr);

  // 1. First self-heal and reconcile past days cleanly, excluding effectiveDate so this
  // completion is evaluated below with accurate diffDays, toast messages, and milestone flags.
  const completedForReconcile = completedPlanDays.filter(
    d => getDateForDayNumber(d, planYear) !== effectiveDate
  );

  const { reconciledStreak, shieldedDates } = reconcileUserStreak(
    authoritativeState,
    todayStr,
    completedForReconcile,
    planYear
  );

  // Capture carry-over baseline AFTER reconciling gaps/shields so breaks are respected accurately
  const baseline = computeCarryOverBaseline(reconciledStreak);

  const prevLastDate = reconciledStreak.lastCompletedDate;
  const prevStreak = reconciledStreak.currentStreak || 0;
  let longestStreak = reconciledStreak.longestStreak || 0;
  const prevShields =
    typeof reconciledStreak.shieldsAvailable === 'number' ? reconciledStreak.shieldsAvailable : 1;
  const completedDays = Array.isArray(reconciledStreak.completedDays)
    ? [...reconciledStreak.completedDays]
    : [];
  const history: StreakHistoryItem[] = normalizeHistory(
    Array.isArray(reconciledStreak.history) ? [...reconciledStreak.history] : []
  );

  let alertMessage = '';
  let isAlreadyCompletedToday = false;
  const isShieldUsed = shieldedDates.length > 0;
  let isNewShieldAwarded = false;
  let isStreakReset = false;

  // Add day number to completedDays if provided
  if (typeof dayNumber === 'number' && !completedDays.includes(dayNumber)) {
    completedDays.push(dayNumber);
  }

  // Strictly match by calendar date (YYYY-MM-DD) so Day 1 of 2027 never collides with Day 1 of 2026
  const existingHistoryIdx = history.findIndex(h => h.date === effectiveDate);

  if (!prevLastDate || prevStreak === 0) {
    // 1. Brand new streak start or restart
    if (existingHistoryIdx >= 0) {
      history[existingHistoryIdx] = makeHistoryEntry(effectiveDate, 'completed', dayNumber);
    } else {
      history.push(makeHistoryEntry(effectiveDate, 'completed', dayNumber));
    }
    alertMessage = "🔥 Reading completed! You've started a 1-day streak!";
  } else {
    const diffDays = getDayDifference(effectiveDate, prevLastDate);

    if (diffDays === 0) {
      // Same day reading
      isAlreadyCompletedToday = true;
      if (existingHistoryIdx >= 0) {
        history[existingHistoryIdx] = makeHistoryEntry(effectiveDate, 'completed', dayNumber);
      } else {
        history.push(makeHistoryEntry(effectiveDate, 'completed', dayNumber));
      }
      alertMessage = "Completed for today! 🔥 Keep your streak burning!";
    } else if (diffDays === 1) {
      // Consecutive day (+1 streak) — works seamlessly across Dec 31 -> Jan 1
      if (existingHistoryIdx >= 0) {
        history[existingHistoryIdx] = makeHistoryEntry(effectiveDate, 'completed', dayNumber);
      } else {
        history.push(makeHistoryEntry(effectiveDate, 'completed', dayNumber));
      }
    } else if (diffDays < 0) {
      // Past day backfill / catch-up
      if (existingHistoryIdx >= 0) {
        history[existingHistoryIdx] = makeHistoryEntry(effectiveDate, 'completed', dayNumber);
      } else {
        history.push(makeHistoryEntry(effectiveDate, 'completed', dayNumber));
      }
      alertMessage = `📖 Past reading recorded! Keep up the faithful walk with GOD!`;
    } else {
      // Gap with no shields left
      isStreakReset = true;
      if (existingHistoryIdx >= 0) {
        history[existingHistoryIdx] = makeHistoryEntry(effectiveDate, 'completed', dayNumber);
      } else {
        history.push(makeHistoryEntry(effectiveDate, 'completed', dayNumber));
      }
      alertMessage = "Streak reset to 1 day. Welcome back to GOD'S Word! 📖";
    }
  }

  const normalizedHistory = normalizeHistory(history);
  completedDays.sort((a, b) => a - b);

  // Recalculate accurately from history while preserving unbroken carry-over count across years
  const totals = computeStreakTotalsWithCarryOver(reconciledStreak, normalizedHistory, baseline);
  const currentStreak = isStreakReset ? 1 : totals.currentStreak;
  longestStreak = Math.max(longestStreak, totals.longestStreak, currentStreak);
  const shieldsAvailable = isStreakReset ? Math.min(MAX_SHIELDS, Math.max(0, prevShields)) : totals.shieldsAvailable;

  if (!alertMessage) {
    if (isShieldUsed) {
      alertMessage = `🛡️ Streak Shield Saved Your Streak! Continued to ${currentStreak} Days 🔥!`;
    } else {
      alertMessage = `🔥 Streak on fire! ${currentStreak} Days completed!`;
    }
    if (shieldsAvailable > prevShields && currentStreak % SHIELD_REWARD_DAYS === 0) {
      isNewShieldAwarded = true;
      alertMessage += ` 🛡️ Milestone reached! You earned +1 Streak Shield! (${shieldsAvailable}/${MAX_SHIELDS})`;
    }
  }

  const completedHistory = normalizedHistory.filter(h => h.status === 'completed');
  const finalLastDate =
    completedHistory.length > 0 ? completedHistory[completedHistory.length - 1].date : effectiveDate;

  const updatedData: UserReadingStreak = {
    userId,
    planId,
    currentStreak,
    longestStreak,
    shieldsAvailable: Math.min(MAX_SHIELDS, Math.max(0, shieldsAvailable)),
    lastCompletedDate: finalLastDate,
    completedDays,
    history: normalizedHistory.slice(-MAX_HISTORY_ENTRIES),
    updatedAt: new Date().toISOString()
  };

  // Persist to Firestore
  if (db) {
    const docId = getStreakDocId(userId, planId);
    const docRef = doc(db, 'user_reading_streaks', docId);
    await setDoc(
      docRef,
      {
        ...updatedData,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }

  return {
    success: true,
    alertMessage,
    isAlreadyCompletedToday,
    isShieldUsed,
    isNewShieldAwarded,
    isStreakReset,
    newStreak: currentStreak,
    updatedData
  };
};

/**
 * Explicit one-click restore and resynchronization of user streak & shields.
 * Recalculates from all completed days and ensures shields are restored.
 */
export const restoreUserStreak = async (
  userId: string,
  planId: ReadingPlanId,
  currentStreakState: UserReadingStreak,
  completedPlanDays: number[] = [],
  planYear: number = new Date().getFullYear()
): Promise<UserReadingStreak> => {
  if (!userId) {
    throw new Error('User must be authenticated to restore streak.');
  }

  const { restoredStreak } = restoreAndHealStreak(currentStreakState, completedPlanDays, planYear);

  if (db) {
    const docId = getStreakDocId(userId, planId);
    const docRef = doc(db, 'user_reading_streaks', docId);
    await setDoc(
      docRef,
      {
        ...restoredStreak,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }

  return restoredStreak;
};
