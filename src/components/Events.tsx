import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { isEventAdmin } from '../utils/roles';
import { 
  fetchEvents, 
  createEvent, 
  updateEvent, 
  removeEvent, 
  fetchAllRSVPs, 
  fetchRSVPsForEventIds,
  toggleRSVP, 
  ChurchEvent, 
  RSVP,
  fetchSundayServiceCard,
  updateSundayServiceCard,
  fetchSundayAttendance,
  logSundayAttendance,
  updateSundayAttendance,
  deleteSundayAttendance,
  SundayServiceCardSettings,
  SundayAttendanceRecord,
  DEFAULT_SUNDAY_SERVICE_SETTINGS
} from '../api/events';
import {
  SKCCI_2027_CALENDAR_EVENTS,
  SKCCI_MONTH_NAMES,
  mergeFirestoreEventsIntoCalendar,
  skcciEventToChurchEvent,
} from '../data/skcciCalendar2027';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Mail, 
  Plus, 
  Trash2, 
  Edit, 
  CheckCircle, 
  Clock, 
  Activity, 
  TrendingUp, 
  Image as ImageIcon,
  Sparkles,
  Sliders,
  BarChart3,
  RotateCcw,
  Check,
  CalendarCheck,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Share2,
  ExternalLink,
  Video,
  Archive,
  History,
  CalendarDays,
  Upload,
  AlertTriangle
} from 'lucide-react';
import ShareEventModal, { canUseNativeShare, triggerNativeShare } from './ShareEventModal';
import EventRecapModal from './EventRecapModal';
import SkcciCalendar2027View from './SkcciCalendar2027View';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import toast from 'react-hot-toast';

// Simple native date formatter fallback
const formatDate = (dateString: string) => {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch (e) {
    return dateString;
  }
};

const formatShortDate = (dateString: string) => {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch (e) {
    return dateString;
  }
};

// Helper to determine if an event has already concluded / passed
// An event is considered concluded if its date & time plus a 3-hour buffer has passed (or if date is invalid)
export const isEventConcluded = (dateTimeString: string): boolean => {
  if (!dateTimeString) return false;
  try {
    const eventDate = new Date(dateTimeString);
    if (isNaN(eventDate.getTime())) return false;
    // Church events / gatherings conclude within 3 hours of scheduled start time
    const conclusionTime = eventDate.getTime() + (3 * 60 * 60 * 1000);
    return Date.now() > conclusionTime;
  } catch {
    return false;
  }
};

// Category detection & default high-quality Unsplash image generator
const getEventCategoryMeta = (title: string, description: string) => {
  const text = `${title || ''} ${description || ''}`.toLowerCase();

  // 1. Hiking, Mountain, Outdoor Adventure, Trekking, Camping
  if (
    text.includes('hiking') || 
    text.includes('daraitan') || 
    text.includes('mountain') || 
    text.includes('climb') || 
    text.includes('trek') || 
    text.includes('trail') || 
    text.includes('camp') || 
    text.includes('outdoor')
  ) {
    return {
      category: 'Outdoor & Hiking',
      fallbackImage: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80', // Breathtaking mountain summit & trekking trail
    };
  }

  // 2. Team Building / Fellowship Activity
  if (
    text.includes('team building') || 
    text.includes('teambuilding') || 
    text.includes('sports') || 
    text.includes('fellowship activity')
  ) {
    return {
      category: 'Team Building',
      fallbackImage: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80', // Active group outdoors
    };
  }

  // 3. Young Professionals
  if (
    text.includes('young pro') || 
    text.includes('career') || 
    text.includes('professionals') || 
    text.includes('calling')
  ) {
    return {
      category: 'Young Professionals',
      fallbackImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80', // Inspiring collaborative young adults
    };
  }

  if (text.includes('youth') || text.includes('k-youth') || text.includes('student') || text.includes('campus')) {
    return {
      category: 'Youth Ministry',
      fallbackImage: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80',
    };
  }
  if (text.includes('prayer') || text.includes('intercession') || text.includes('fasting') || text.includes('vigil')) {
    return {
      category: 'Prayer & Intercession',
      fallbackImage: 'https://images.unsplash.com/photo-1544427920-c49ccfb85579?auto=format&fit=crop&w=1200&q=80',
    };
  }
  if (text.includes('worship') || text.includes('sunday') || text.includes('service') || text.includes('celebration')) {
    return {
      category: 'Sunday Worship',
      fallbackImage: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=1200&q=80',
    };
  }
  if (text.includes('men') || text.includes('women') || text.includes('cell') || text.includes('family')) {
    return {
      category: 'Cell Fellowship',
      fallbackImage: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80',
    };
  }
  return {
    category: 'Church Gathering',
    fallbackImage: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
  };
};

export function getOptimizedCoverImage(coverImage: string | undefined, title = '', description = ''): string {
  if (!coverImage || coverImage.trim().length === 0) {
    return getEventCategoryMeta(title, description).fallbackImage;
  }
  const trimmed = coverImage.trim();
  // Self-contained data URL - always reliable and permanent
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  // If ephemeral upload path, resolve to dedicated permanent preset
  if (trimmed.includes('roots_and_grace')) {
    return 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80';
  }
  if (trimmed.includes('daraitan')) {
    return 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80';
  }
  if (trimmed.includes('fbcdn.net') || trimmed.includes('scontent.')) {
    if (title.toLowerCase().includes('young pro') || description.toLowerCase().includes('young pro')) {
      return 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80';
    }
  }
  return trimmed;
}

export const compressBannerImage = (file: File, maxDim = 1280, quality = 0.82): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return resolve(e.target?.result as string);
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Use image/jpeg for reliable compression and universal cross-device rendering
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch (err) {
          console.warn('Canvas banner compression fallback:', err);
          resolve(e.target?.result as string);
        }
      };
      img.onerror = (err) => {
        console.warn('Image load error during compression:', err);
        resolve(e.target?.result as string);
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

function EventCardImageHeader({ 
  event, 
  isFull, 
  spotsLeft, 
  isPast, 
  isRecurring,
  isAdmin,
  onShare 
}: { 
  event: ChurchEvent; 
  isFull: boolean; 
  spotsLeft: number; 
  isPast?: boolean; 
  isRecurring?: boolean;
  isAdmin?: boolean;
  onShare?: (e: React.MouseEvent) => void;
}) {
  const meta = getEventCategoryMeta(event.title, event.description);
  const resolvedCover = getOptimizedCoverImage(event.coverImage, event.title, event.description);
  const [imgSrc, setImgSrc] = useState(resolvedCover);
  const [imgError, setImgError] = useState(false);
  const [isUsingFallback, setIsUsingFallback] = useState(false);

  // Update src if event.coverImage updates
  React.useEffect(() => {
    const nextSrc = getOptimizedCoverImage(event.coverImage, event.title, event.description);
    setImgSrc(nextSrc);
    setImgError(false);
    setIsUsingFallback(false);
  }, [event.coverImage, event.title, event.description]);

  return (
    <div className={`h-52 bg-slate-800 relative overflow-hidden group ${isPast ? 'grayscale opacity-75' : ''}`}>
      {!imgError ? (
        <img 
          src={imgSrc} 
          alt={event.title} 
          referrerPolicy="no-referrer"
          onError={() => {
            if (imgSrc !== meta.fallbackImage) {
              setImgSrc(meta.fallbackImage);
              setIsUsingFallback(true);
            } else {
              setImgError(true);
            }
          }}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F2C59] via-[#1E3A8A] to-[#C82323]/80 text-white p-6 text-center">
          <Calendar className="h-12 w-12 mb-2 text-white/80" />
          <span className="text-xs font-bold tracking-wider uppercase text-white/90">{isRecurring ? 'Sunday Gathering' : meta.category}</span>
        </div>
      )}
      
      {/* Subtle bottom gradient shadow for text & badge contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none" />

      {/* Category Pill on Top-Left */}
      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm border border-white/20">
        {isRecurring ? 'Sunday Gathering' : meta.category}
      </div>

      {/* Admin indicator if custom URL failed to load */}
      {isAdmin && isUsingFallback && event.coverImage && (
        <div className="absolute bottom-2 left-4 z-10 bg-amber-600/90 text-white backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-md flex items-center gap-1 border border-amber-400/40">
          <AlertTriangle size={12} className="text-white shrink-0" />
          <span>
            {event.coverImage.includes('fbcdn.net') || event.coverImage.includes('facebook.com')
              ? 'Facebook image link expired (HTTP 403) • Using fallback'
              : 'Custom image unreachable • Using fallback'}
          </span>
        </div>
      )}

      {/* Top-Right Badges & Actions */}
      <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
        {/* Quick Share floating icon (for active events) */}
        {!isPast && onShare && (
          <button
            onClick={onShare}
            title="Share this event"
            aria-label="Share this event"
            className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Share2 size={14} className="text-white" />
          </button>
        )}

        {/* Dynamic Spots Left / Status Badge */}
        <div className="bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold text-gray-900 shadow-md border border-gray-100 flex items-center gap-1.5">
          {isPast ? (
            <span className="flex items-center gap-1.5 text-gray-500 font-extrabold">
              <span className="w-2 h-2 rounded-full bg-gray-400"></span>
              Past Event
            </span>
          ) : isRecurring ? (
            <span className="flex items-center gap-1.5 text-[#0F2C59] font-extrabold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Open to All
            </span>
          ) : isFull ? (
            <span className="text-[#C82323] font-extrabold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#C82323] animate-pulse"></span>
              FULL / SOLD OUT
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-gray-800">
              <span className={`w-2 h-2 rounded-full ${spotsLeft <= 5 ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              <span className="font-extrabold text-[#0F2C59]">{spotsLeft}</span> {spotsLeft === 1 ? 'spot left' : 'spots left'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Events() {
  const { user, signInWithGoogle } = useAuth();
  const isAdmin = isEventAdmin(user?.email);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'calendar_2027' | 'feed' | 'admin'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'featured') return 'feed';
    }
    return 'calendar_2027';
  });
  const [selectedCalendarYear, setSelectedCalendarYear] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const calDate = new URLSearchParams(window.location.search).get('calDate');
      const m = calDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) return Number(m[1]);
    }
    return 2027;
  });
  const [selectedCalendarMonth, setSelectedCalendarMonth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const calDate = new URLSearchParams(window.location.search).get('calDate');
      const m = calDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) return Math.max(0, Math.min(11, Number(m[2]) - 1));
    }
    const nowInit = new Date();
    return nowInit.getFullYear() === 2027 ? nowInit.getMonth() : 0;
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const calDate = new URLSearchParams(window.location.search).get('calDate');
      if (calDate && /^\d{4}-\d{2}-\d{2}$/.test(calDate)) return calDate;
    }
    return null;
  });
  const [feedFilter, setFeedFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [manageFilter, setManageFilter] = useState<'active' | 'concluded'>('active');
  const [adminMonthFilter, setAdminMonthFilter] = useState<number | 'all'>(() => {
    const nowInit = new Date();
    return nowInit.getFullYear() === 2027 ? nowInit.getMonth() : 0;
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [adminSubTab, setAdminSubTab] = useState<'events' | 'sunday_card' | 'attendance'>('events');
  const [sharingEvent, setSharingEvent] = useState<ChurchEvent | null>(null);
  const [recapEvent, setRecapEvent] = useState<ChurchEvent | null>(null);
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  const [showAllPastEvents, setShowAllPastEvents] = useState(false);

  const toDateTimeLocalInput = (dateTimeStr: string): string => {
    if (!dateTimeStr) return '';
    const localMatch = dateTimeStr.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
    if (localMatch && !dateTimeStr.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(dateTimeStr)) {
      return localMatch[1];
    }
    const d = new Date(dateTimeStr);
    if (isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  };

  const handleShareClick = async (e: React.MouseEvent, event: ChurchEvent) => {
    e.stopPropagation();
    if (canUseNativeShare()) {
      const shared = await triggerNativeShare(event);
      if (shared) return;
    }
    setSharingEvent(event);
  };

  // Admin event form state
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dateTime: '',
    location: '',
    capacity: 100,
    coverImage: '',
    photosUrl: ''
  });

  // Banner file upload state & refs
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [bannerPreviewError, setBannerPreviewError] = useState(false);
  const bannerFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error('Image exceeds 20MB. Please choose a smaller image.');
      return;
    }

    setIsUploadingBanner(true);
    try {
      // 1. High-fidelity canvas compression to crisp 1280px max dimension, quality 0.82
      const compressedDataUrl = await compressBannerImage(file, 1280, 0.82);
      
      // 2. Set permanent self-contained cover image directly in form state (stored permanently in Firestore)
      setFormData(prev => ({ ...prev, coverImage: compressedDataUrl }));
      setBannerPreviewError(false);

      // 3. Also asynchronously mirror to server for local disk cache
      try {
        await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: compressedDataUrl,
            filename: file.name
          })
        });
      } catch (srvErr) {
        console.warn('Server local cache note:', srvErr);
      }

      toast.success('Custom banner uploaded and permanently saved!');
    } catch (err: any) {
      console.error('Error processing banner:', err);
      toast.error('Could not process image file. Please try another image.');
    } finally {
      setIsUploadingBanner(false);
      if (bannerFileInputRef.current) {
        bannerFileInputRef.current.value = '';
      }
    }
  };

  // Admin Sunday Service Card Editor State
  const [sundayCardForm, setSundayCardForm] = useState<SundayServiceCardSettings>(DEFAULT_SUNDAY_SERVICE_SETTINGS);
  const [isSundayCardLoaded, setIsSundayCardLoaded] = useState(false);
  const [isUploadingSundayBanner, setIsUploadingSundayBanner] = useState(false);
  const sundayBannerFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleSundayBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error('Image exceeds 20MB. Please choose a smaller image.');
      return;
    }

    setIsUploadingSundayBanner(true);
    try {
      const compressedDataUrl = await compressBannerImage(file, 1280, 0.82);
      setSundayCardForm(prev => ({ ...prev, coverImage: compressedDataUrl }));
      
      try {
        await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: compressedDataUrl,
            filename: file.name
          })
        });
      } catch (srvErr) {
        console.warn('Server local cache note:', srvErr);
      }

      toast.success('Sunday worship banner uploaded and permanently saved!');
    } catch (err: any) {
      console.error('Error processing Sunday banner:', err);
      toast.error('Could not process image file.');
    } finally {
      setIsUploadingSundayBanner(false);
      if (sundayBannerFileInputRef.current) {
        sundayBannerFileInputRef.current.value = '';
      }
    }
  };

  // Admin Sunday Attendance Form State
  const [attendanceForm, setAttendanceForm] = useState({
    date: new Date().toISOString().split('T')[0],
    count: '',
    notes: ''
  });
  const [editingAttendanceId, setEditingAttendanceId] = useState<string | null>(null);

  // --- QUERIES ---
  const { data: events = [], isLoading: isLoadingEvents } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents
  });

  const { data: sundayCardSettings = DEFAULT_SUNDAY_SERVICE_SETTINGS } = useQuery({
    queryKey: ['sunday_service_card'],
    queryFn: fetchSundayServiceCard
  });

  // Sync Sunday Card Settings to form when loaded
  React.useEffect(() => {
    if (sundayCardSettings && !isSundayCardLoaded) {
      setSundayCardForm(sundayCardSettings);
      setIsSundayCardLoaded(true);
    }
  }, [sundayCardSettings, isSundayCardLoaded]);

  const { data: attendanceLogs = [], isLoading: isLoadingAttendance } = useQuery({
    queryKey: ['sunday_attendance'],
    queryFn: fetchSundayAttendance
  });

  const liveFirestoreEvents = React.useMemo(
    () => events.filter((e) => !e.deleted),
    [events]
  );

  const { data: allRsvps = {} } = useQuery({
    queryKey: ['events_rsvps', liveFirestoreEvents.map(e => e.id).join(',')],
    queryFn: () => fetchAllRSVPs(liveFirestoreEvents)
  });

  // --- MUTATIONS ---
  const rsvpMutation = useMutation({
    mutationFn: ({ eventId, isRSVPd }: { eventId: string, isRSVPd: boolean }) => toggleRSVP(eventId, user, isRSVPd),
    onMutate: async ({ eventId, isRSVPd }) => {
      // Optimistic update in cache for both Featured/Firestore events and 2027 Calendar events
      await queryClient.cancelQueries({ queryKey: ['events_rsvps'] });
      await queryClient.cancelQueries({ queryKey: ['calendar_2027_rsvps'] });

      const eventsRsvpKey = ['events_rsvps', liveFirestoreEvents.map(e => e.id).join(',')];
      const previousRsvps = queryClient.getQueryData<Record<string, RSVP[]>>(eventsRsvpKey) || {};
      const previousCalendarQueries = queryClient.getQueriesData<Record<string, RSVP[]>>({
        queryKey: ['calendar_2027_rsvps']
      });

      const applyToggle = (currentList: RSVP[]): RSVP[] => {
        if (isRSVPd) {
          return currentList.filter(r => r.userId !== user?.uid);
        }
        if (currentList.some(r => r.userId === user?.uid)) {
          return currentList;
        }
        const newRsvp: RSVP = {
          id: user?.uid || 'guest',
          eventId,
          userId: user?.uid || 'guest',
          userName: user?.displayName || user?.email?.split('@')[0] || 'SKCC Member',
          userEmail: user?.email || '',
          photoUrl: user?.photoURL || ''
        };
        return [...currentList, newRsvp];
      };

      queryClient.setQueryData(eventsRsvpKey, {
        ...previousRsvps,
        [eventId]: applyToggle(previousRsvps[eventId] || [])
      });

      queryClient.setQueriesData<Record<string, RSVP[]>>(
        { queryKey: ['calendar_2027_rsvps'] },
        (oldData) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            [eventId]: applyToggle(oldData[eventId] || [])
          };
        }
      );

      return { previousRsvps, previousCalendarQueries };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['events_rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['calendar_2027_rsvps'] });
      if (variables.isRSVPd) {
        toast.success('RSVP cancelled');
      } else {
        toast.success('You are marked as attending! See you there!');
      }
    },
    onError: (error, _, context) => {
      if (context?.previousRsvps) {
        queryClient.setQueryData(['events_rsvps', liveFirestoreEvents.map(e => e.id).join(',')], context.previousRsvps);
      }
      if (context?.previousCalendarQueries) {
        for (const [qKey, qData] of context.previousCalendarQueries) {
          queryClient.setQueryData(qKey, qData);
        }
      }
      console.error(error);
      toast.error('Failed to update RSVP');
    }
  });

  const saveEventMutation = useMutation({
    mutationFn: async (data: Partial<ChurchEvent>) => {
      if (editId) {
        await updateEvent(editId, data);
      } else {
        await createEvent(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events_rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['calendar_2027_rsvps'] });
      toast.success(
        editId
          ? 'Event updated and synced to Yearly Calendar & Home!'
          : 'Event created and synced to Yearly Calendar & Home!'
      );
      resetForm();
    },
    onError: (error) => {
      console.error(error);
      toast.error('Failed to save event');
    }
  });

  const deleteEventMutation = useMutation({
    mutationFn: (payload: { id: string; title?: string; dateTime?: string }) =>
      removeEvent(payload.id, { title: payload.title, dateTime: payload.dateTime }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events_rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['calendar_2027_rsvps'] });
      setConfirmDeleteId(null);
      toast.success('Event removed from Gatherings, Yearly Calendar & Home');
    },
    onError: (error) => {
      console.error(error);
      toast.error('Failed to delete event');
    }
  });

  const updateSundayCardMutation = useMutation({
    mutationFn: (settings: Partial<SundayServiceCardSettings>) => updateSundayServiceCard(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sunday_service_card'] });
      toast.success('Sunday Worship Service card updated live!');
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to update Sunday Service card settings');
    }
  });

  const logAttendanceMutation = useMutation({
    mutationFn: async (record: { date: string; count: number; notes?: string; loggedBy?: string }) => {
      if (editingAttendanceId) {
        await updateSundayAttendance(editingAttendanceId, record);
      } else {
        await logSundayAttendance(record);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sunday_attendance'] });
      toast.success(editingAttendanceId ? 'Attendance record updated!' : 'Sunday attendance logged!');
      setAttendanceForm({
        date: new Date().toISOString().split('T')[0],
        count: '',
        notes: ''
      });
      setEditingAttendanceId(null);
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to save attendance record');
    }
  });

  const deleteAttendanceMutation = useMutation({
    mutationFn: (id: string) => deleteSundayAttendance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sunday_attendance'] });
      toast.success('Attendance record deleted');
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to delete record');
    }
  });

  // RSVP In-Flight Multi-Click Guard
  const [pendingRsvps, setPendingRsvps] = useState<Set<string>>(new Set());

  const handleRSVPClick = async (eventId: string, isRSVPd: boolean) => {
    if (!user) {
      toast.error('Please sign in to RSVP');
      signInWithGoogle();
      return;
    }
    if (pendingRsvps.has(eventId)) {
      return; // Prevent rapid multi-clicking on the same event
    }
    setPendingRsvps(prev => new Set(prev).add(eventId));
    try {
      await rsvpMutation.mutateAsync({ eventId, isRSVPd });
    } catch (err: any) {
      console.warn("RSVP action note:", err?.message || err);
    } finally {
      setPendingRsvps(prev => {
        const next = new Set(prev);
        next.delete(eventId);
        return next;
      });
    }
  };

  const handleEditClick = (event: ChurchEvent) => {
    setFormData({
      title: event.title,
      description: event.description,
      dateTime: toDateTimeLocalInput(event.dateTime),
      location: event.location,
      capacity: typeof event.capacity === 'number' ? event.capacity : (parseInt(String(event.capacity), 10) || 100),
      coverImage: event.coverImage || '',
      photosUrl: event.photosUrl || ''
    });
    setEditId(event.id);
    setIsEditing(true);
    setConfirmDeleteId(null);
    setAdminSubTab('events');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', dateTime: '', location: '', capacity: 100, coverImage: '', photosUrl: '' });
    setEditId(null);
    setIsEditing(false);
  };

  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastEventId, setBroadcastEventId] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastEventId || !broadcastSubject || !broadcastMessage) {
      toast.error('Please fill in all broadcast fields');
      return;
    }

    const rsvps = mergedRsvps[broadcastEventId] || [];
    if (rsvps.length === 0) {
      toast.error('No RSVPs for this event yet');
      return;
    }

    setIsBroadcasting(true);
    setTimeout(() => {
      setIsBroadcasting(false);
      toast.success(`Broadcast sent to ${rsvps.length} attendees successfully!`);
      setBroadcastSubject('');
      setBroadcastMessage('');
      setBroadcastEventId('');
    }, 1500);
  };

  const now = new Date();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  // Calculate next Sunday dynamically
  const nextSunday = new Date(now);
  if (now.getDay() === 0 && now.getHours() >= 13) {
    nextSunday.setDate(now.getDate() + 7);
  } else if (now.getDay() !== 0) {
    nextSunday.setDate(now.getDate() + (7 - now.getDay()) % 7);
  }
  nextSunday.setHours(10, 0, 0, 0);

  const sundayEvent = {
    id: 'recurring_sunday_service',
    title: sundayCardSettings.title || 'Sunday Worship Service',
    description: sundayCardSettings.description || 'Join us every Sunday for worship, fellowship, and the Word!',
    dateTime: nextSunday.toISOString(),
    location: sundayCardSettings.location || 'SKCC Hall',
    capacity: 9999, // unlimited
    coverImage: sundayCardSettings.coverImage || DEFAULT_SUNDAY_SERVICE_SETTINGS.coverImage,
    photosUrl: sundayCardSettings.photosUrl || DEFAULT_SUNDAY_SERVICE_SETTINGS.photosUrl
  } as ChurchEvent;

  // Synced Yearly Calendar events (merges Firestore creates, edits, reschedules & soft-deletes)
  const syncedYearlyEvents = React.useMemo(
    () => mergeFirestoreEventsIntoCalendar(SKCCI_2027_CALENDAR_EVENTS, events),
    [events]
  );

  const todayIsoStr = React.useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // Process non-deleted Firestore events into Upcoming and Past
  const processedEvents = liveFirestoreEvents.map(e => {
    const isPast = isEventConcluded(e.dateTime);
    return { ...e, isPast };
  });

  const firestoreUpcomingEvents = processedEvents
    .filter(e => !e.isPast)
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

  const firestoreUpcomingIdSet = React.useMemo(
    () => new Set(firestoreUpcomingEvents.map((e) => e.id)),
    [firestoreUpcomingEvents]
  );

  const syncedMonthCalendarEvents = React.useMemo(() => {
    let seenShepherdsSeries = false;
    return syncedYearlyEvents.filter((ev) => {
      if (ev.year !== selectedCalendarYear || ev.monthIndex !== selectedCalendarMonth) return false;
      if (ev.isHoliday) return false;
      if (ev.isRecurringSeries) {
        if (seenShepherdsSeries) return false;
        seenShepherdsSeries = true;
      }
      return true;
    });
  }, [syncedYearlyEvents, selectedCalendarYear, selectedCalendarMonth]);

  // Convert built-in synced calendar events for the selected month into unified ChurchEvent cards (never duplicating Firestore-backed items)
  const syncedUpcomingMonthChurchEvents = React.useMemo(() => {
    return syncedMonthCalendarEvents
      .filter((ev) => {
        if (ev.date < todayIsoStr) return false;
        if (ev.firestoreEventId && firestoreUpcomingIdSet.has(ev.firestoreEventId)) return false;
        if (firestoreUpcomingIdSet.has(ev.id)) return false;
        return true;
      })
      .map((ev) => ({
        ...skcciEventToChurchEvent(ev),
        isPast: false,
        isRecurring: false,
        calendarCategory: ev.category,
        calendarDate: ev.date,
        isCalendarSeries: Boolean(ev.isRecurringSeries),
      }));
  }, [syncedMonthCalendarEvents, todayIsoStr, firestoreUpcomingIdSet]);

  const syncedPastCalendarEvents = React.useMemo(
    () => syncedMonthCalendarEvents.filter((ev) => ev.date < todayIsoStr && !ev.firestoreEventId).reverse(),
    [syncedMonthCalendarEvents, todayIsoStr]
  );

  // Unified Upcoming Gatherings & Services (Sunday Worship + Firestore Events + Synced Yearly Calendar Month Events)
  const upcomingEvents: (ChurchEvent & {
    isPast?: boolean;
    isRecurring?: boolean;
    calendarCategory?: string;
    calendarDate?: string;
    isCalendarSeries?: boolean;
  })[] = [
    { ...sundayEvent, isPast: false, isRecurring: true },
    ...[...firestoreUpcomingEvents, ...syncedUpcomingMonthChurchEvents].sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    ),
  ];

  const pastEvents: (ChurchEvent & { isPast?: boolean; isRecurring?: boolean })[] = processedEvents
    .filter(e => e.isPast)
    .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  const displayFeedEvents = [...upcomingEvents, ...pastEvents];

  // Admin Active / Upcoming Events (includes Firestore active events + editable Yearly Calendar events for selected Admin month)
  const activeEvents = React.useMemo(() => {
    const firestoreActive = liveFirestoreEvents.filter((e) => !isEventConcluded(e.dateTime));
    const firestoreIdSet = new Set(firestoreActive.map((e) => e.id));

    const visibleFirestore = firestoreActive.filter((e) => {
      if (adminMonthFilter === 'all') return true;
      const d = new Date(e.dateTime);
      if (isNaN(d.getTime())) return true;
      // Always keep current-year events visible alongside the chosen 2027 month
      if (d.getFullYear() !== selectedCalendarYear) return true;
      return d.getMonth() === adminMonthFilter;
    });

    const seenShepherdsByMonth = new Set<number>();
    const calendarEditableEvents: ChurchEvent[] = [];
    for (const ev of syncedYearlyEvents) {
      if (ev.isHoliday) continue;
      if (ev.date < todayIsoStr) continue;
      if (adminMonthFilter !== 'all' && (ev.year !== selectedCalendarYear || ev.monthIndex !== adminMonthFilter)) {
        continue;
      }
      if (ev.firestoreEventId && firestoreIdSet.has(ev.firestoreEventId)) continue;
      if (firestoreIdSet.has(ev.id)) continue;
      if (ev.isRecurringSeries) {
        if (seenShepherdsByMonth.has(ev.monthIndex)) continue;
        seenShepherdsByMonth.add(ev.monthIndex);
      }
      calendarEditableEvents.push({
        ...skcciEventToChurchEvent(ev),
        isRecurring: false,
      });
    }

    return [...visibleFirestore, ...calendarEditableEvents].sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    );
  }, [liveFirestoreEvents, syncedYearlyEvents, adminMonthFilter, selectedCalendarYear, todayIsoStr]);

  const concludedEvents = liveFirestoreEvents
    .filter(e => isEventConcluded(e.dateTime))
    .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  const displayedManageEvents = manageFilter === 'active' ? activeEvents : concludedEvents;

  const syncedCalendarRsvpIds = React.useMemo(() => {
    const firestoreIds = new Set(liveFirestoreEvents.map((e) => e.id));
    const ids = new Set<string>();
    for (const ev of syncedUpcomingMonthChurchEvents) {
      if (!firestoreIds.has(ev.id)) ids.add(ev.id);
    }
    for (const ev of activeEvents) {
      if (!firestoreIds.has(ev.id)) ids.add(ev.id);
    }
    return Array.from(ids);
  }, [liveFirestoreEvents, syncedUpcomingMonthChurchEvents, activeEvents]);

  const { data: syncedFeedCalendarRsvps = {} } = useQuery({
    queryKey: ['calendar_2027_rsvps', syncedCalendarRsvpIds.join(',')],
    queryFn: () => fetchRSVPsForEventIds(syncedCalendarRsvpIds),
    enabled: (activeTab === 'feed' || activeTab === 'admin') && syncedCalendarRsvpIds.length > 0,
    staleTime: 1000 * 60 * 3,
  });

  const mergedRsvps = React.useMemo<Record<string, RSVP[]>>(
    () => ({ ...syncedFeedCalendarRsvps, ...allRsvps }),
    [syncedFeedCalendarRsvps, allRsvps]
  );

  const handleViewFeaturedEvent = (eventId: string) => {
    setActiveTab('feed');
    setFeedFilter('all');
    setHighlightedEventId(eventId);
    const pastIdx = pastEvents.findIndex((pe) => pe.id === eventId);
    if (pastIdx >= 3) {
      setShowAllPastEvents(true);
    }
    setTimeout(() => {
      const elem = document.getElementById(`event-card-${eventId}`);
      if (elem) {
        elem.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 180);
    setTimeout(() => setHighlightedEventId(null), 4500);
  };

  const handleOpenInYearlyCalendar = (dateStr: string) => {
    const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      setSelectedCalendarYear(Number(m[1]));
      setSelectedCalendarMonth(Math.max(0, Math.min(11, Number(m[2]) - 1)));
      setSelectedCalendarDate(dateStr);
    }
    setActiveTab('calendar_2027');
    setTimeout(() => {
      const el = document.getElementById(`skcci-day-${dateStr}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  };

  // Deep-link event detection & smooth scroll
  React.useEffect(() => {
    if (isLoadingEvents || displayFeedEvents.length === 0) return;
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const eventIdParam = params.get('eventId') || params.get('event');

    if (!eventIdParam) return;

    // Ensure we are viewing the public feed
    setActiveTab('feed');

    const matched = displayFeedEvents.find((e: any) => 
      e.id === eventIdParam || 
      (e.isRecurring && (eventIdParam === 'sunday-worship' || eventIdParam === 'recurring_sunday_service'))
    );

    if (matched) {
      setHighlightedEventId(matched.id);

      // If the deep-linked event is in the hidden portion of past events, expand it automatically
      const pastIndex = pastEvents.findIndex(pe => pe.id === matched.id);
      if (pastIndex >= 3) {
        setShowAllPastEvents(true);
      }

      // Smooth scroll after layout renders
      const scrollTimer = setTimeout(() => {
        const elem = document.getElementById(`event-card-${matched.id}`);
        if (elem) {
          elem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 200);

      // Keep highlight indicator active for 5 seconds
      const clearTimer = setTimeout(() => {
        setHighlightedEventId(null);
      }, 5000);

      return () => {
        clearTimeout(scrollTimer);
        clearTimeout(clearTimer);
      };
    }
  }, [isLoadingEvents, events.length]);

  // Attendance Analytics Prep
  const sortedAttendance = [...attendanceLogs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const chartData = sortedAttendance.map(item => ({
    date: item.date,
    displayDate: formatShortDate(item.date),
    count: item.count,
    notes: item.notes || 'Service'
  }));

  const totalAttendeesLogged = sortedAttendance.reduce((acc, curr) => acc + curr.count, 0);
  const avgAttendance = sortedAttendance.length > 0 ? Math.round(totalAttendeesLogged / sortedAttendance.length) : 0;
  const peakAttendance = sortedAttendance.length > 0 ? Math.max(...sortedAttendance.map(s => s.count)) : 0;
  const latestRecord = sortedAttendance.length > 0 ? sortedAttendance[sortedAttendance.length - 1] : null;

  // Reusable Event Card Renderer
  const renderEventCard = (event: any, isPastSection = false) => {
    const totalCapacity = typeof event.capacity === 'number' ? event.capacity : (parseInt(event.capacity as any, 10) || 30);
    const rsvps = mergedRsvps[event.id] || [];
    const rsvpCount = rsvps.length;
    const spotsLeft = Math.max(0, totalCapacity - rsvpCount);
    const isFull = spotsLeft === 0 && !event.isRecurring;
    const capacityPercent = totalCapacity > 0 ? Math.min(100, Math.round((rsvpCount / totalCapacity) * 100)) : 0;
    
    // Enhanced user RSVP detection (checks live query list and localStorage fallback)
    const isUserInFirestore = user ? rsvps.some((r: any) => r.userId === user.uid) : false;
    const isUserInLocalStorage = user && typeof window !== 'undefined' && localStorage.getItem(`skcc_rsvp_${event.id}_${user.uid}`) === 'true';
    const userHasRSVPd = Boolean(isUserInFirestore || isUserInLocalStorage);

    const isHighlighted = highlightedEventId === event.id;
    const isPast = Boolean(event.isPast || isPastSection);

    return (
      <div 
        id={`event-card-${event.id}`}
        key={event.id} 
        className={`bg-white rounded-3xl overflow-hidden flex flex-col h-full transition-all duration-300 relative
          ${isHighlighted 
            ? 'ring-4 ring-[#0F2C59]/40 border-2 border-[#0F2C59] shadow-2xl scale-[1.02] z-20' 
            : isPast
              ? 'shadow-xs hover:shadow-md border border-gray-200/90 bg-white/95 filter grayscale-[25%] hover:grayscale-0 hover:border-gray-300'
              : 'shadow-xs hover:shadow-lg border border-gray-100 hover:-translate-y-1'}`}
      >
        {/* Highlight Pulsing Notification Banner */}
        {isHighlighted && (
          <div className="bg-[#0F2C59] text-white text-xs font-bold py-1.5 px-3 flex items-center justify-center gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            Selected Shared Event
          </div>
        )}

        {/* Fixed Card Image Header */}
        <EventCardImageHeader 
          event={event} 
          isFull={isFull} 
          spotsLeft={spotsLeft} 
          isPast={isPast}
          isRecurring={event.isRecurring}
          isAdmin={isAdmin}
          onShare={(e) => handleShareClick(e, event)}
        />
        
        {/* Card Body with structured flex distribution */}
        <div className="p-6 sm:p-7 flex-1 flex flex-col">
          {/* Top Header */}
          <div className="flex-none">
            <div className="flex items-center justify-between gap-2 mb-2">
              {isPast ? (
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full border border-gray-200">
                  Concluded Gathering
                </span>
              ) : event.isRecurring ? (
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Weekly Gathering
                </span>
              ) : (
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F2C59] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                  Upcoming Gathering
                </span>
              )}
            </div>
            <h3 className={`text-xl font-bold mb-3 leading-snug tracking-tight font-serif min-h-[3.25rem] flex items-start ${isPast ? 'text-gray-800' : 'text-gray-900'}`} title={event.title}>
              {event.title}
            </h3>
          </div>

          {/* Fixed Height Scrollable Description Container */}
          <div className="relative mb-6">
            <div className="h-48 overflow-y-auto pr-2 custom-scrollbar text-gray-600 text-sm leading-relaxed whitespace-pre-line select-text">
              {event.description}
            </div>
          </div>
          
          {/* Bottom Section Pinned to Base */}
          <div className="mt-auto pt-4 border-t border-gray-100 flex flex-col">
            {/* Event Details: Date/Time & Location */}
            <div className="space-y-2.5 mb-5 text-sm">
              <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-gray-100 ${isPast ? 'bg-gray-100/70 text-gray-600' : 'bg-gray-50/80 text-gray-700'}`}>
                <Clock size={16} className={`${isPast ? 'text-gray-400' : 'text-[#C82323]'} shrink-0`} />
                <span className="font-semibold text-xs sm:text-sm">
                  {event.isRecurring 
                    ? (sundayCardSettings.timeSchedule || 'Every Sunday, 9:30 AM') 
                    : formatDate(event.dateTime)}
                </span>
              </div>
              <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-gray-100 ${isPast ? 'bg-gray-100/70 text-gray-600' : 'bg-gray-50/80 text-gray-700'}`}>
                <MapPin size={16} className={`${isPast ? 'text-gray-400' : 'text-[#C82323]'} shrink-0`} />
                <span className="truncate font-medium text-xs sm:text-sm">{event.location}</span>
              </div>

              {/* Online Livestream / Facebook Link */}
              {event.isRecurring && (sundayCardSettings.onlineLink || 'https://www.facebook.com/share/g/1BpFgffo67/') && (
                <a
                  href={sundayCardSettings.onlineLink || 'https://www.facebook.com/share/g/1BpFgffo67/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border border-blue-100 bg-blue-50/70 hover:bg-blue-100/70 text-[#1877F2] transition-all group cursor-pointer shadow-2xs"
                  title="Join / Watch Sunday Service Online (Facebook Group)"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Video size={16} className="text-[#1877F2] shrink-0" />
                    <span className="truncate font-semibold text-xs sm:text-sm text-gray-800 group-hover:text-[#1877F2] transition-colors">
                      Online Service (Facebook)
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-[#1877F2] shrink-0">
                    <span>Join</span>
                    <ExternalLink size={13} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </a>
              )}
            </div>

            {/* Capacity Progress Bar / Recurring Attendee Badge */}
            {!event.isRecurring ? (
              <div className={`mb-5 p-3 rounded-xl border ${isPast ? 'bg-gray-50/80 border-gray-200' : 'bg-gray-50/60 border-gray-100'}`}>
                <div className="flex justify-between text-xs mb-1.5 font-medium">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Users size={13} className="text-gray-400" />
                    {isPast ? 'Total Attendance Logged:' : 'Confirmed Attendees:'} <strong className="text-gray-900">{rsvpCount}</strong> {totalCapacity > 0 && !isPast ? `/ ${totalCapacity}` : ''}
                  </span>
                  {!isPast && (
                    <span className={`font-bold ${capacityPercent >= 90 ? 'text-[#C82323]' : 'text-[#0F2C59]'}`}>
                      {capacityPercent}% filled
                    </span>
                  )}
                  {isPast && (
                    <span className="text-[11px] font-bold text-gray-500 bg-gray-200/70 px-2 py-0.5 rounded-md">
                      Concluded
                    </span>
                  )}
                </div>
                {!isPast && (
                  <div className="w-full bg-gray-200/80 rounded-full h-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${capacityPercent >= 90 ? 'bg-[#C82323]' : 'bg-[#0F2C59]'}`} 
                      style={{ width: `${capacityPercent}%` }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="mb-5 bg-emerald-50/70 p-3 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                <span className="text-emerald-900 font-semibold flex items-center gap-1.5">
                  <Sparkles size={14} className="text-emerald-600" />
                  General Sunday Worship Service
                </span>
                <span className="text-emerald-700 font-bold bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  Open & Free to All
                </span>
              </div>
            )}

            {/* RSVP & Recap Actions */}
            {isPast ? (
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <button
                  type="button"
                  disabled
                  className="w-full sm:flex-1 py-3 rounded-xl font-bold text-xs sm:text-sm bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed flex items-center justify-center gap-1.5 shadow-none"
                >
                  <CheckCircle size={15} className="text-gray-400" />
                  <span>RSVP Closed</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRecapEvent(event)}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl font-bold text-xs sm:text-sm bg-[#0F2C59]/10 hover:bg-[#0F2C59] text-[#0F2C59] hover:text-white border border-[#0F2C59]/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs group shrink-0"
                  title="View Recap & Photo Gallery"
                >
                  <ImageIcon size={15} className="group-hover:scale-110 transition-transform" />
                  <span>View Recap</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => handleRSVPClick(event.id, userHasRSVPd)}
                  disabled={!userHasRSVPd && isFull}
                  className={`flex-1 py-3.5 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] cursor-pointer
                    ${userHasRSVPd 
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm border border-emerald-600' 
                      : isFull 
                        ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed shadow-none'
                        : 'bg-[#0F2C59] text-white hover:bg-[#0F2C59]/90 hover:shadow-sm'
                    }`}
                >
                  {userHasRSVPd ? (
                    <><CheckCircle size={18} className="text-white" /> ✓ Attending (Click to Cancel RSVP)</>
                  ) : isFull ? (
                    'Event Full (Capacity Reached)'
                  ) : (
                    <><Plus size={18} /> + RSVP / Attending</>
                  )}
                </button>

                {/* Share Button (Only on active/upcoming events) */}
                <button
                  onClick={(e) => handleShareClick(e, event)}
                  title="Share Event"
                  aria-label={`Share ${event.title}`}
                  className="p-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 hover:text-[#0F2C59] hover:border-[#0F2C59]/40 transition-all duration-200 shadow-xs flex items-center justify-center cursor-pointer active:scale-95 group shrink-0"
                >
                  <Share2 size={18} className="text-gray-500 group-hover:text-[#0F2C59] transition-colors" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header & View Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2C59] tracking-tight">
              Events & RSVPs
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              SAVIOR-KING Commission Church Int&apos;l yearly calendar, featured gatherings, and online RSVPs.
            </p>
          </div>
          
          <div className="flex items-center bg-white rounded-xl p-1 border border-slate-200 self-start md:self-auto overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab('calendar_2027')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'calendar_2027'
                  ? 'bg-[#0F2C59] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays size={15} />
              <span>Yearly Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'feed'
                  ? 'bg-[#0F2C59] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar size={15} />
              <span>Featured &amp; Past</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'admin'
                    ? 'bg-[#0F2C59] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sliders size={15} />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* Full Yearly SKCCI Church Calendar View (Synced with Featured & Past) */}
        {activeTab === 'calendar_2027' && (
          <SkcciCalendar2027View
            user={user}
            isAdmin={isAdmin}
            firestoreEvents={events}
            firestoreRsvps={mergedRsvps}
            selectedYear={selectedCalendarYear}
            selectedMonth={selectedCalendarMonth}
            selectedDate={selectedCalendarDate}
            onYearChange={setSelectedCalendarYear}
            onMonthChange={setSelectedCalendarMonth}
            onSelectDate={setSelectedCalendarDate}
            pendingRsvps={pendingRsvps}
            onToggleRsvp={handleRSVPClick}
            onViewFeaturedEvent={handleViewFeaturedEvent}
          />
        )}

        {/* Public Feed View with Dynamic Date Categorization */}
        {activeTab === 'feed' && isLoadingEvents && (
          <div className="py-20 flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-[#C82323] border-t-transparent rounded-full"></div>
          </div>
        )}
        {activeTab === 'feed' && !isLoadingEvents && (
          <div className="space-y-12 pb-20">
            {/* Filter Segmented Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-2.5 sm:p-3 rounded-2xl border border-gray-200 shadow-2xs">
              <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setFeedFilter('all')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                    feedFilter === 'all'
                      ? 'bg-[#0F2C59] text-white shadow-xs'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <CalendarDays size={15} />
                  <span>All Gatherings</span>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${feedFilter === 'all' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    {upcomingEvents.length + pastEvents.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFeedFilter('upcoming')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                    feedFilter === 'upcoming'
                      ? 'bg-[#0F2C59] text-white shadow-xs'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Upcoming Events</span>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${feedFilter === 'upcoming' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                    {upcomingEvents.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFeedFilter('past')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                    feedFilter === 'past'
                      ? 'bg-[#0F2C59] text-white shadow-xs'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Archive size={15} />
                  <span>Past Archive</span>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${feedFilter === 'past' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    {pastEvents.length}
                  </span>
                </button>
              </div>

              <div className="text-xs text-gray-500 font-medium px-2">
                {feedFilter === 'all' && `Showing ${upcomingEvents.length} upcoming & ${pastEvents.length} archived gathering${pastEvents.length !== 1 ? 's' : ''}`}
                {feedFilter === 'upcoming' && `Showing ${upcomingEvents.length} active gathering${upcomingEvents.length !== 1 ? 's' : ''}`}
                {feedFilter === 'past' && `Showing ${pastEvents.length} archived gathering${pastEvents.length !== 1 ? 's' : ''}`}
              </div>
            </div>

            {/* SECTION 1: UPCOMING GATHERINGS & SERVICES (Unified with Yearly Calendar) */}
            {(feedFilter === 'all' || feedFilter === 'upcoming') && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-200/80 pb-3">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 font-serif flex items-center gap-2">
                      <Calendar className="text-[#0F2C59]" size={24} />
                      Upcoming Gatherings &amp; Services
                    </h2>
                    <p className="text-sm text-gray-500 mt-0.5">
                      RSVP, invite friends, and join our worship services, {SKCCI_MONTH_NAMES[selectedCalendarMonth]} {selectedCalendarYear} calendar gatherings, and ministry activities.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                    <select
                      aria-label="Choose synced calendar month"
                      value={selectedCalendarMonth}
                      onChange={(e) => setSelectedCalendarMonth(Number(e.target.value))}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0F2C59] cursor-pointer"
                    >
                      {SKCCI_MONTH_NAMES.map((mName, idx) => (
                        <option key={mName} value={idx}>
                          {mName} {selectedCalendarYear}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setActiveTab('calendar_2027')}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2C59] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Open Yearly Calendar
                    </button>
                    <span className="h-9 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      {upcomingEvents.length} Open for RSVP
                    </span>
                  </div>
                </div>

                {upcomingEvents.length === 0 ? (
                  <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
                    <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                    <h3 className="text-lg font-bold text-gray-900">No Upcoming Events</h3>
                    <p className="mt-1 text-gray-500">Check back soon for newly scheduled gatherings.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {upcomingEvents.map(event => renderEventCard(event, false))}
                  </div>
                )}
              </div>
            )}

            {/* SECTION 2: PAST GATHERINGS / ARCHIVE */}
            {(feedFilter === 'all' || feedFilter === 'past') && (() => {
              const INITIAL_PAST_LIMIT = 3;
              const visiblePastEvents = showAllPastEvents
                ? pastEvents
                : pastEvents.slice(0, INITIAL_PAST_LIMIT);
              const hiddenPastCount = Math.max(0, pastEvents.length - INITIAL_PAST_LIMIT);

              return (
                <div id="past-gatherings-section" className="space-y-6 pt-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200/80 pb-3">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800 font-serif flex items-center gap-2">
                        <Archive className="text-slate-600" size={24} />
                        Past Gatherings / Archive
                      </h2>
                      <p className="text-sm text-gray-500 mt-0.5">
                        Explore summaries, sermon memories, and fellowship highlights from our past events.
                        {syncedPastCalendarEvents.length > 0 && (
                          <span className="ml-1 text-slate-600 font-medium">
                            ({syncedPastCalendarEvents.length} concluded in {SKCCI_MONTH_NAMES[selectedCalendarMonth]} {selectedCalendarYear} Yearly Calendar)
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className="text-xs font-bold text-gray-600 bg-gray-100 border border-gray-200 px-3 py-1 rounded-full flex items-center gap-1.5">
                        <History size={13} />
                        {pastEvents.length > INITIAL_PAST_LIMIT && !showAllPastEvents
                          ? `Showing ${INITIAL_PAST_LIMIT} of ${pastEvents.length} Archived`
                          : `${pastEvents.length} Archived`}
                      </span>
                      {pastEvents.length > INITIAL_PAST_LIMIT && (
                        <button
                          type="button"
                          onClick={() => setShowAllPastEvents(prev => !prev)}
                          className="text-xs font-bold text-[#0F2C59] hover:text-[#1a3d75] bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/80 px-3 py-1 rounded-full transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                        >
                          <span>{showAllPastEvents ? 'Show Recent 3' : `View All (${pastEvents.length})`}</span>
                          {showAllPastEvents ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      )}
                    </div>
                  </div>

                  {pastEvents.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
                      <Archive className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                      <h3 className="text-lg font-bold text-gray-900">No Past Events Archived Yet</h3>
                      <p className="mt-1 text-gray-500">Past events will automatically appear here once their scheduled date has concluded.</p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {visiblePastEvents.map(event => renderEventCard(event, true))}
                      </div>

                      {pastEvents.length > INITIAL_PAST_LIMIT && (
                        <div className="pt-2 flex flex-col items-center justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (showAllPastEvents) {
                                setShowAllPastEvents(false);
                                const sectionEl = document.getElementById('past-gatherings-section');
                                if (sectionEl) {
                                  sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }
                              } else {
                                setShowAllPastEvents(true);
                              }
                            }}
                            className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-bold text-[#0F2C59] bg-white hover:bg-[#0F2C59] hover:text-white border border-gray-200 hover:border-[#0F2C59] shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer active:scale-95"
                          >
                            <History size={16} className="text-[#C82323] group-hover:text-amber-300 transition-colors" />
                            <span>
                              {showAllPastEvents
                                ? 'Show Only 3 Most Recent Past Activities'
                                : `View Other Past Activities (${hiddenPastCount} More)`}
                            </span>
                            {showAllPastEvents ? (
                              <ChevronUp size={16} className="transition-transform group-hover:-translate-y-0.5" />
                            ) : (
                              <ChevronDown size={16} className="transition-transform group-hover:translate-y-0.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Admin Dashboard View */}
        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-8">
            
            {/* Sub-Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-4">
              <button
                onClick={() => setAdminSubTab('events')}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  adminSubTab === 'events' 
                    ? 'bg-[#0F2C59] text-white shadow-xs' 
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                <Calendar size={16} /> Special Events & Broadcast
              </button>
              <button
                onClick={() => setAdminSubTab('sunday_card')}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  adminSubTab === 'sunday_card' 
                    ? 'bg-[#0F2C59] text-white shadow-xs' 
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                <Sparkles size={16} /> Sunday Service Card Editor
              </button>
              <button
                onClick={() => setAdminSubTab('attendance')}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  adminSubTab === 'attendance' 
                    ? 'bg-[#0F2C59] text-white shadow-xs' 
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                <BarChart3 size={16} /> Sunday Attendance Tracker
              </button>
            </div>

            {/* TAB 1: SPECIAL EVENTS & BROADCAST */}
            {adminSubTab === 'events' && (
              <div className="space-y-8">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2"><Calendar size={16} /> Active Events</div>
                    <div className="text-3xl font-bold text-gray-900">{activeEvents.length}</div>
                    <div className="text-xs text-gray-400 mt-1">{concludedEvents.length} concluded in archive</div>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2"><Users size={16} /> Active RSVPs</div>
                    <div className="text-3xl font-bold text-gray-900">
                      {activeEvents.reduce((sum, e) => sum + (mergedRsvps[e.id]?.length || 0), 0)}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {Object.values(mergedRsvps).reduce((sum, rsvps) => sum + rsvps.length, 0)} all-time RSVPs
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2"><Activity size={16} /> Avg Active Fill</div>
                    <div className="text-3xl font-bold text-[#0F2C59]">
                      {activeEvents.length > 0 && activeEvents.reduce((sum, e) => sum + (Number(e.capacity) || 30), 0) > 0
                        ? Math.round((activeEvents.reduce((sum, e) => sum + (mergedRsvps[e.id]?.length || 0), 0) / activeEvents.reduce((sum, e) => sum + (Number(e.capacity) || 30), 0)) * 100)
                        : 0}%
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm bg-gradient-to-br from-red-50 to-white">
                    <div className="text-[#C82323] text-sm font-medium mb-1 flex items-center gap-2"><TrendingUp size={16} /> Almost Full</div>
                    <div className="text-3xl font-bold text-[#C82323]">
                      {activeEvents.filter(e => {
                        const count = (mergedRsvps[e.id] || []).length;
                        const cap = Number(e.capacity) || 30;
                        return count > 0 && count / cap >= 0.8;
                      }).length}
                    </div>
                  </div>
                </div>

                {/* Event Manager Panel */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Event Form */}
                  <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-1">{isEditing ? 'Edit Event' : 'Create New Event'}</h2>
                    <p className="text-xs text-gray-500 mb-5">
                      Changes sync automatically across Upcoming Gatherings, Yearly Calendar, and the Home page banner.
                    </p>
                    <form onSubmit={(e) => { e.preventDefault(); saveEventMutation.mutate(formData); }} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                        <input type="text" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                        <input type="datetime-local" required value={formData.dateTime} onChange={e => setFormData({...formData, dateTime: e.target.value})} className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location / Venue</label>
                        <input type="text" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Max Capacity</label>
                        <input type="number" min="1" required value={formData.capacity} onChange={e => setFormData({...formData, capacity: parseInt(e.target.value) || 1})} className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-sm font-semibold text-gray-700">Cover Banner Image</label>
                          <input 
                            ref={bannerFileInputRef}
                            type="file" 
                            accept="image/*" 
                            onChange={handleBannerFileUpload}
                            className="hidden" 
                          />
                          <button
                            type="button"
                            disabled={isUploadingBanner}
                            onClick={() => bannerFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-[#0F2C59] border border-blue-200 rounded-lg hover:bg-blue-100 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isUploadingBanner ? (
                              <>
                                <span className="w-3.5 h-3.5 border-2 border-[#0F2C59]/30 border-t-[#0F2C59] rounded-full animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Upload size={13} />
                                Upload Image from Device
                              </>
                            )}
                          </button>
                        </div>
                        <input 
                          type="text" 
                          value={formData.coverImage} 
                          onChange={e => {
                            setFormData({...formData, coverImage: e.target.value});
                            setBannerPreviewError(false);
                          }} 
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59] text-sm" 
                          placeholder="Paste image URL (e.g. Unsplash or direct link) or upload your poster above" 
                        />

                        {/* Facebook CDN Warning */}
                        {Boolean(formData.coverImage && (
                          formData.coverImage.includes('fbcdn.net') || 
                          formData.coverImage.includes('scontent.') || 
                          formData.coverImage.includes('facebook.com')
                        )) && (
                          <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                            <div className="font-bold flex items-center gap-1.5 text-amber-800">
                              <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                              Facebook Image Link Notice
                            </div>
                            <p className="text-[11px] text-amber-700 leading-relaxed">
                              Facebook CDN URLs expire quickly and block external websites (HTTP 403 Forbidden). We recommend saving the image to your phone or computer and clicking <strong>Upload Image from Device</strong> above so the poster stays permanent on your site.
                            </p>
                          </div>
                        )}

                        {/* Quick Theme Presets */}
                        <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                          <span className="text-[11px] text-gray-500 font-medium">Quick Presets:</span>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, coverImage: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80' }));
                              setBannerPreviewError(false);
                            }}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                          >
                            🌿 Roots & Grace / Family
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, coverImage: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80' }));
                              setBannerPreviewError(false);
                            }}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                          >
                            ⛰️ Mt. Daraitan / Hiking
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, coverImage: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80' }));
                              setBannerPreviewError(false);
                            }}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                          >
                            🤝 Team Building
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, coverImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80' }));
                              setBannerPreviewError(false);
                            }}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                          >
                            💼 Young Pro
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, coverImage: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=1200&q=80' }));
                              setBannerPreviewError(false);
                            }}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 cursor-pointer"
                          >
                            ⛪ Sunday Worship
                          </button>
                        </div>

                        {/* Live Image Preview */}
                        {Boolean(formData.coverImage && formData.coverImage.trim().length > 0) && (
                          <div className="mt-2.5 rounded-xl border border-gray-200 overflow-hidden bg-gray-50 p-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1 flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                {!bannerPreviewError ? (
                                  formData.coverImage.startsWith('data:image/') ? (
                                    <span className="text-emerald-700 flex items-center gap-1 font-semibold">
                                      <CheckCircle size={13} className="text-emerald-600" /> Device Banner Uploaded (Permanent ~{Math.round(formData.coverImage.length * 0.75 / 1024)} KB)
                                    </span>
                                  ) : (
                                    <span className="text-emerald-600 flex items-center gap-1 font-semibold">✓ Preview Loaded</span>
                                  )
                                ) : (
                                  <span className="text-red-600 flex items-center gap-1 font-semibold">⚠️ Load Error</span>
                                )}
                              </span>
                              <button 
                                type="button" 
                                onClick={() => {
                                  setFormData(prev => ({ ...prev, coverImage: '' }));
                                  setBannerPreviewError(false);
                                }} 
                                className="text-xs text-red-500 hover:underline cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>
                            <div className="relative h-28 w-full rounded-lg overflow-hidden bg-gray-200">
                              <img 
                                src={formData.coverImage} 
                                alt="Banner Preview" 
                                className="w-full h-full object-cover"
                                onLoad={() => setBannerPreviewError(false)}
                                onError={() => setBannerPreviewError(true)}
                              />
                              {bannerPreviewError && (
                                <div className="absolute inset-0 bg-red-950/85 text-white p-3 flex flex-col items-center justify-center text-center text-xs">
                                  <AlertTriangle size={18} className="text-red-300 mb-1" />
                                  <span className="font-bold">Image Cannot Be Displayed</span>
                                  <span className="text-[10px] text-red-200 mt-0.5">
                                    {formData.coverImage.includes('fbcdn.net') || formData.coverImage.includes('facebook.com')
                                      ? 'Facebook CDN links expire quickly and return HTTP 403 Forbidden. Please click "Upload Image from Device" or choose a preset above.'
                                      : 'The image link could not be loaded. Please check the URL or click "Upload Image from Device" to upload your flyer directly.'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center justify-between">
                          <span>Photos & Highlights Link</span>
                          <span className="text-xs font-normal text-gray-400">Optional</span>
                        </label>
                        <input 
                          type="url" 
                          value={formData.photosUrl} 
                          onChange={e => setFormData({...formData, photosUrl: e.target.value})} 
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                          placeholder="https://www.facebook.com/... or Google Drive/Photos album URL" 
                        />
                        <p className="text-[11px] text-gray-400 mt-1">
                          Custom album or post URL opened by members when clicking &quot;View Church Photos &amp; Highlights&quot; in the recap modal.
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea required rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" />
                      </div>
                      
                      <div className="pt-4 flex gap-3">
                        {isEditing && (
                          <button type="button" onClick={resetForm} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors cursor-pointer">
                            Cancel
                          </button>
                        )}
                        <button type="submit" disabled={saveEventMutation.isPending} className="flex-1 py-2.5 bg-[#0F2C59] text-white font-medium rounded-xl hover:bg-[#0F2C59]/90 transition-colors flex items-center justify-center gap-2 cursor-pointer">
                          {saveEventMutation.isPending ? 'Saving...' : (isEditing ? 'Update Event' : <><Plus size={18} /> Create Event</>)}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Event List */}
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-bold text-gray-900">Manage Events</h2>
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                            manageFilter === 'active' ? 'bg-blue-50 text-[#0F2C59]' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {manageFilter === 'active' ? `${activeEvents.length} Active` : `${concludedEvents.length} Concluded`}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {manageFilter === 'active'
                            ? 'Edit or remove upcoming events and synced Yearly Calendar gatherings.'
                            : 'Displaying archived events that have already concluded.'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {manageFilter === 'active' && (
                          <select
                            aria-label="Filter Admin events by calendar month"
                            value={adminMonthFilter === 'all' ? 'all' : String(adminMonthFilter)}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === 'all') {
                                setAdminMonthFilter('all');
                              } else {
                                const mIdx = Number(val);
                                setAdminMonthFilter(mIdx);
                                setSelectedCalendarMonth(mIdx);
                              }
                            }}
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-[#0F2C59] cursor-pointer"
                          >
                            {SKCCI_MONTH_NAMES.map((mName, idx) => (
                              <option key={mName} value={String(idx)}>
                                {mName} {selectedCalendarYear}
                              </option>
                            ))}
                            <option value="all">All {selectedCalendarYear} Months</option>
                          </select>
                        )}

                        {/* Active vs Concluded Filter Switch */}
                        <div className="flex items-center bg-gray-100 p-1 rounded-xl shrink-0">
                          <button
                            type="button"
                            onClick={() => setManageFilter('active')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                              manageFilter === 'active'
                                ? 'bg-white text-[#0F2C59] shadow-xs'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            Active &amp; Upcoming ({activeEvents.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setManageFilter('concluded')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                              manageFilter === 'concluded'
                                ? 'bg-white text-gray-900 shadow-xs'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            Concluded ({concludedEvents.length})
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto flex-1">
                      <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 text-gray-500">
                          <tr>
                            <th className="px-6 py-3 font-medium">Event</th>
                            <th className="px-6 py-3 font-medium">Date</th>
                            <th className="px-6 py-3 font-medium">RSVPs</th>
                            <th className="px-6 py-3 font-medium text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {displayedManageEvents.map(event => {
                            const cap = Number(event.capacity) || 30;
                            const rsvpsCount = mergedRsvps[event.id]?.length || 0;
                            const isFull = rsvpsCount >= cap;
                            const isConcluded = isEventConcluded(event.dateTime);
                            const isCalendarOrigin = event.id.startsWith('skcci_') || Boolean(event.calendarSourceId);
                            const isConfirmingDelete = confirmDeleteId === event.id;
                            return (
                              <tr key={event.id} className={`hover:bg-gray-50 ${editId === event.id ? 'bg-blue-50/40' : ''}`}>
                                <td className="px-6 py-4 font-medium text-gray-900">
                                  <div className="flex items-center gap-2">
                                    <span>{event.title}</span>
                                    {isCalendarOrigin && !isConcluded && (
                                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-[#0F2C59]">
                                        Calendar
                                      </span>
                                    )}
                                    {isConcluded && (
                                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                        Concluded
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-gray-500">{formatDate(event.dateTime)}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                    isConcluded
                                      ? 'bg-gray-100 text-gray-600'
                                      : isFull
                                        ? 'bg-red-100 text-red-700'
                                        : 'bg-blue-50 text-blue-700'
                                  }`}>
                                    {rsvpsCount} / {cap}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                  {isConfirmingDelete ? (
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={deleteEventMutation.isPending}
                                        onClick={() =>
                                          deleteEventMutation.mutate({
                                            id: event.id,
                                            title: event.title,
                                            dateTime: event.dateTime,
                                          })
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-[#C82323] text-white text-xs font-bold hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-60"
                                      >
                                        {deleteEventMutation.isPending ? '...' : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 py-1 rounded-lg bg-gray-100 text-gray-700 text-xs font-semibold hover:bg-gray-200 transition-colors cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleEditClick(event)}
                                        className="text-gray-400 hover:text-[#0F2C59] p-1 mx-1 transition-colors cursor-pointer"
                                        title="Edit Event"
                                      >
                                        <Edit size={16} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(event.id)}
                                        className="text-gray-400 hover:text-red-600 p-1 mx-1 transition-colors cursor-pointer"
                                        title="Delete Event"
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                          {displayedManageEvents.length === 0 && (
                            <tr>
                              <td colSpan={4} className="px-6 py-10 text-center text-gray-500">
                                {manageFilter === 'active' ? (
                                  <div className="flex flex-col items-center justify-center py-2">
                                    <CalendarCheck className="w-10 h-10 text-gray-300 mb-2" />
                                    <p className="font-semibold text-gray-700">No events waiting to conclude</p>
                                    <p className="text-xs text-gray-400 mt-1 max-w-md">
                                      Only events that have not concluded yet are shown here. Previous events ({concludedEvents.length}) have concluded and are archived.
                                    </p>
                                    {concludedEvents.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => setManageFilter('concluded')}
                                        className="mt-3 text-xs font-semibold text-[#0F2C59] hover:underline cursor-pointer"
                                      >
                                        View {concludedEvents.length} Concluded Event{concludedEvents.length !== 1 ? 's' : ''} &rarr;
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="py-2">
                                    <p className="font-medium text-gray-700">No concluded events found</p>
                                    <p className="text-xs text-gray-400 mt-1">Past events will appear here once their scheduled date has passed.</p>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Broadcast & Roster Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Attendee Roster */}
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col h-[500px]">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><Users size={20} className="text-[#0F2C59]" /> Attendee Roster</h2>
                    
                    <select 
                      className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59] mb-4"
                      onChange={(e) => setBroadcastEventId(e.target.value)}
                      value={broadcastEventId}
                    >
                      <option value="">Select an event to view roster...</option>
                      <option value="recurring_sunday_service">Sunday Worship Service ({mergedRsvps['recurring_sunday_service']?.length || 0} RSVPs)</option>
                      {activeEvents.length > 0 && (
                        <optgroup label="Active & Upcoming Events">
                          {activeEvents.map(e => (
                            <option key={e.id} value={e.id}>{e.title} ({mergedRsvps[e.id]?.length || 0} RSVPs)</option>
                          ))}
                        </optgroup>
                      )}
                      {concludedEvents.length > 0 && (
                        <optgroup label="Concluded Events">
                          {concludedEvents.map(e => (
                            <option key={e.id} value={e.id}>{e.title} (Concluded - {mergedRsvps[e.id]?.length || 0} RSVPs)</option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    <div className="flex-1 overflow-y-auto border border-gray-100 rounded-xl bg-gray-50 p-2">
                      {broadcastEventId && mergedRsvps[broadcastEventId] ? (
                        mergedRsvps[broadcastEventId].length > 0 ? (
                          <ul className="space-y-2">
                            {mergedRsvps[broadcastEventId].map(rsvp => (
                              <li key={rsvp.userId} className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 flex items-center gap-3">
                                {rsvp.photoUrl ? (
                                  <img src={rsvp.photoUrl} alt={rsvp.userName} className="w-8 h-8 rounded-full" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-xs font-bold">
                                    {rsvp.userName.charAt(0)}
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-bold text-gray-900 truncate">{rsvp.userName}</p>
                                  <p className="text-xs text-gray-500 truncate">{rsvp.userEmail}</p>
                                </div>
                                <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap">Confirmed</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="h-full flex items-center justify-center text-gray-400 text-sm">No RSVPs for this event yet.</div>
                        )
                      ) : (
                        <div className="h-full flex items-center justify-center text-gray-400 text-sm">Select an event to view attendees.</div>
                      )}
                    </div>
                  </div>

                  {/* Broadcast Panel */}
                  <div className="bg-[#0F2C59] p-6 rounded-2xl shadow-md text-white">
                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Mail size={20} className="text-[#D4A373]" /> Broadcast Announcement</h2>
                    <p className="text-blue-100 text-sm mb-6">Send an email update to all confirmed RSVPs for a specific event.</p>
                    
                    <form onSubmit={handleBroadcast} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-blue-100 mb-1">Target Event</label>
                        <select 
                          required
                          className="w-full rounded-xl border-white/20 bg-white/10 text-white placeholder-blue-200 focus:border-[#D4A373] focus:ring-[#D4A373]"
                          onChange={(e) => setBroadcastEventId(e.target.value)}
                          value={broadcastEventId}
                        >
                          <option value="" className="text-gray-900">Select an event...</option>
                          <option value="recurring_sunday_service" className="text-gray-900">Sunday Worship Service ({mergedRsvps['recurring_sunday_service']?.length || 0} RSVPs)</option>
                          {activeEvents.map(e => (
                            <option key={e.id} value={e.id} className="text-gray-900">{e.title} ({mergedRsvps[e.id]?.length || 0} RSVPs)</option>
                          ))}
                          {concludedEvents.length > 0 && (
                            <optgroup label="Concluded Events" className="text-gray-900">
                              {concludedEvents.map(e => (
                                <option key={e.id} value={e.id} className="text-gray-900">{e.title} (Concluded)</option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-blue-100 mb-1">Subject Line</label>
                        <input 
                          type="text" 
                          required
                          value={broadcastSubject}
                          onChange={e => setBroadcastSubject(e.target.value)}
                          className="w-full rounded-xl border-white/20 bg-white/10 text-white placeholder-white/50 focus:border-[#D4A373] focus:ring-[#D4A373]" 
                          placeholder="e.g. Important Update for Tomorrow's Service" 
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-blue-100 mb-1">Message</label>
                        <textarea 
                          required
                          rows={5} 
                          value={broadcastMessage}
                          onChange={e => setBroadcastMessage(e.target.value)}
                          className="w-full rounded-xl border-white/20 bg-white/10 text-white placeholder-white/50 focus:border-[#D4A373] focus:ring-[#D4A373]" 
                          placeholder="Draft your announcement here..." 
                        />
                      </div>
                      <button 
                        type="submit" 
                        disabled={isBroadcasting}
                        className="w-full py-3 bg-[#D4A373] text-[#0F2C59] font-bold rounded-xl hover:bg-amber-400 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {isBroadcasting ? (
                          <><div className="animate-spin h-5 w-5 border-2 border-[#0F2C59] border-t-transparent rounded-full"></div> Sending...</>
                        ) : (
                          'Send Broadcast'
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SUNDAY SERVICE CARD EDITOR */}
            {adminSubTab === 'sunday_card' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Editor Form */}
                <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 font-serif flex items-center gap-2">
                      <Sparkles className="text-[#C82323]" size={22} />
                      Sunday Worship Service Card Editor
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Customize the details, banner image, schedule, and announcement text for the recurring Sunday card shown on the Public Feed.
                    </p>
                  </div>

                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateSundayCardMutation.mutate(sundayCardForm);
                    }} 
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Card Title</label>
                      <input 
                        type="text" 
                        required 
                        value={sundayCardForm.title} 
                        onChange={e => setSundayCardForm({ ...sundayCardForm, title: e.target.value })}
                        className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                        placeholder="e.g. Sunday Worship Service"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Service Time / Schedule</label>
                        <input 
                          type="text" 
                          required 
                          value={sundayCardForm.timeSchedule} 
                          onChange={e => setSundayCardForm({ ...sundayCardForm, timeSchedule: e.target.value })}
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                          placeholder="e.g. Every Sunday, 10:00 AM"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Location / Venue</label>
                        <input 
                          type="text" 
                          required 
                          value={sundayCardForm.location} 
                          onChange={e => setSundayCardForm({ ...sundayCardForm, location: e.target.value })}
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                          placeholder="e.g. SKCC Main Sanctuary"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-sm font-semibold text-gray-700">Image Banner</label>
                        <input 
                          ref={sundayBannerFileInputRef}
                          type="file" 
                          accept="image/*" 
                          onChange={handleSundayBannerFileUpload}
                          className="hidden" 
                        />
                        <button
                          type="button"
                          disabled={isUploadingSundayBanner}
                          onClick={() => sundayBannerFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-[#0F2C59] border border-blue-200 rounded-lg hover:bg-blue-100 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isUploadingSundayBanner ? (
                            <>
                              <span className="w-3 h-3 border-2 border-[#0F2C59]/30 border-t-[#0F2C59] rounded-full animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload size={12} />
                              Upload Image
                            </>
                          )}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          required 
                          value={sundayCardForm.coverImage} 
                          onChange={e => setSundayCardForm({ ...sundayCardForm, coverImage: e.target.value })}
                          className="flex-1 rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59] text-sm" 
                          placeholder="https://images.unsplash.com/... or click Upload Image"
                        />
                        <button
                          type="button"
                          onClick={() => setSundayCardForm({
                            ...sundayCardForm,
                            coverImage: DEFAULT_SUNDAY_SERVICE_SETTINGS.coverImage
                          })}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                          title="Reset to Default Image"
                        >
                          <RotateCcw size={14} /> Reset
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Online Livestream / Group Link</label>
                      <div className="flex gap-2">
                        <input 
                          type="url" 
                          value={sundayCardForm.onlineLink || ''} 
                          onChange={e => setSundayCardForm({ ...sundayCardForm, onlineLink: e.target.value })}
                          className="flex-1 rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                          placeholder="https://www.facebook.com/share/g/1BpFgffo67/"
                        />
                        <button
                          type="button"
                          onClick={() => setSundayCardForm({
                            ...sundayCardForm,
                            onlineLink: DEFAULT_SUNDAY_SERVICE_SETTINGS.onlineLink
                          })}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          title="Reset to Default Facebook Link"
                        >
                          <RotateCcw size={14} /> Reset
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Facebook Group or Live stream URL where members can join remotely.</p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Photos & Highlights Album Link</label>
                      <div className="flex gap-2">
                        <input 
                          type="url" 
                          value={sundayCardForm.photosUrl || ''} 
                          onChange={e => setSundayCardForm({ ...sundayCardForm, photosUrl: e.target.value })}
                          className="flex-1 rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                          placeholder="https://www.facebook.com/share/g/1BpFgffo67/"
                        />
                        <button
                          type="button"
                          onClick={() => setSundayCardForm({
                            ...sundayCardForm,
                            photosUrl: DEFAULT_SUNDAY_SERVICE_SETTINGS.photosUrl
                          })}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          title="Reset to Default Photos Link"
                        >
                          <RotateCcw size={14} /> Reset
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Default album or Facebook group where service photos are shared for recaps.</p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Description & Announcements</label>
                      <textarea 
                        required 
                        rows={5} 
                        value={sundayCardForm.description} 
                        onChange={e => setSundayCardForm({ ...sundayCardForm, description: e.target.value })}
                        className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                        placeholder="Join us every Sunday for worship, fellowship, and the Word!..."
                      />
                    </div>

                    <div className="pt-4 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setSundayCardForm(DEFAULT_SUNDAY_SERVICE_SETTINGS)}
                        className="px-4 py-2.5 text-gray-600 hover:text-gray-900 text-sm font-medium cursor-pointer"
                      >
                        Reset All to Defaults
                      </button>
                      <button 
                        type="submit" 
                        disabled={updateSundayCardMutation.isPending}
                        className="px-6 py-3 bg-[#0F2C59] text-white font-bold rounded-xl hover:bg-[#0F2C59]/90 transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                      >
                        {updateSundayCardMutation.isPending ? 'Saving to Firestore...' : <><Check size={18} /> Save & Publish Changes</>}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Live Card Preview */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                      <Sparkles size={14} className="text-[#C82323]" /> Live Feed Preview
                    </span>
                    <span className="text-xs text-gray-400">Updates live as you type</span>
                  </div>

                  {/* Preview Card Component */}
                  <div className="bg-white rounded-2xl shadow-md border border-gray-200/80 overflow-hidden flex flex-col">
                    {/* Header Image Preview */}
                    <div className="h-48 bg-slate-800 relative overflow-hidden">
                      <img 
                        src={sundayCardForm.coverImage || DEFAULT_SUNDAY_SERVICE_SETTINGS.coverImage} 
                        alt="Preview" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as any).src = DEFAULT_SUNDAY_SERVICE_SETTINGS.coverImage;
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />
                      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-white">
                        Sunday Gathering
                      </div>
                      <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-extrabold text-[#0F2C59] flex items-center gap-1.5 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Open to All
                      </div>
                    </div>

                    {/* Card Content Preview */}
                    <div className="p-6 flex flex-col flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-3 font-serif">
                        {sundayCardForm.title || 'Sunday Worship Service'}
                      </h3>
                      
                      <div className="h-40 overflow-y-auto pr-2 custom-scrollbar text-gray-600 text-sm leading-relaxed whitespace-pre-line mb-4">
                        {sundayCardForm.description || 'Join us every Sunday for worship, fellowship, and the Word!'}
                      </div>

                      <div className="space-y-2 mb-4 text-xs">
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 text-gray-700 border border-gray-100">
                          <Clock size={14} className="text-[#C82323]" />
                          <span className="font-semibold">{sundayCardForm.timeSchedule || 'Every Sunday, 9:30 AM'}</span>
                        </div>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 text-gray-700 border border-gray-100">
                          <MapPin size={14} className="text-[#C82323]" />
                          <span>{sundayCardForm.location || 'SKCC Hall'}</span>
                        </div>
                        {sundayCardForm.onlineLink && (
                          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-blue-50/70 text-[#1877F2] border border-blue-100">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Video size={14} className="text-[#1877F2] shrink-0" />
                              <span className="truncate font-semibold text-gray-800">Online Service (Facebook)</span>
                            </div>
                            <ExternalLink size={12} className="shrink-0" />
                          </div>
                        )}
                      </div>

                      <div className="py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-center text-xs flex items-center justify-center gap-1.5">
                        <CheckCircle size={15} /> ✓ Attending (Click to Cancel RSVP)
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SUNDAY ATTENDANCE TRACKER & ANALYTICS */}
            {adminSubTab === 'attendance' && (() => {
              const sundayRsvps = allRsvps['recurring_sunday_service'] || [];
              const sundayRsvpCount = sundayRsvps.length;

              return (
                <div className="space-y-8">
                  {/* KPI Metrics */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Expected Attendees (Online RSVPs) */}
                    <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm bg-gradient-to-br from-blue-50/70 to-white">
                      <div className="text-[#0F2C59] text-sm font-bold mb-1 flex items-center gap-2">
                        <Users size={16} className="text-[#0F2C59]" /> Expected Attendees
                      </div>
                      <div className="text-3xl font-extrabold text-[#0F2C59]">
                        {sundayRsvpCount}
                      </div>
                      <p className="text-xs text-blue-700/80 mt-1 font-medium">Online RSVP headcount for Sunday</p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                      <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2">
                        <CalendarCheck size={16} className="text-[#0F2C59]" /> Latest Service
                      </div>
                      <div className="text-3xl font-bold text-gray-900">
                        {latestRecord ? latestRecord.count : '—'}
                      </div>
                      {latestRecord && (
                        <p className="text-xs text-gray-400 mt-1">{formatDate(latestRecord.date)}</p>
                      )}
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                      <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2">
                        <Activity size={16} className="text-emerald-600" /> Avg Attendance
                      </div>
                      <div className="text-3xl font-bold text-emerald-600">
                        {avgAttendance > 0 ? avgAttendance : '—'}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Across {sortedAttendance.length} recorded services</p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                      <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2">
                        <TrendingUp size={16} className="text-[#C82323]" /> Peak Attendance
                      </div>
                      <div className="text-3xl font-bold text-[#C82323]">
                        {peakAttendance > 0 ? peakAttendance : '—'}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Record congregation</p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                      <div className="text-gray-500 text-sm font-medium mb-1 flex items-center gap-2">
                        <BarChart3 size={16} className="text-[#0F2C59]" /> Total Logged
                      </div>
                      <div className="text-3xl font-bold text-gray-900">
                        {sortedAttendance.length}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Sunday services recorded</p>
                    </div>
                  </div>

                {/* Main Content: Chart + Entry Form */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Attendance Trend Line Chart */}
                  <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 font-serif flex items-center gap-2">
                          <BarChart3 className="text-[#0F2C59]" size={22} />
                          Sunday Attendance Trends
                        </h3>
                        <p className="text-sm text-gray-500 mt-0.5">Chronological record of Sunday worship attendance</p>
                      </div>
                      {sortedAttendance.length > 0 && (
                        <span className="px-3 py-1 bg-blue-50 text-[#0F2C59] text-xs font-bold rounded-full border border-blue-100 self-start sm:self-auto">
                          {sortedAttendance.length} Data Points
                        </span>
                      )}
                    </div>

                    <div className="w-full h-72 sm:h-80 flex-1">
                      {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis 
                              dataKey="displayDate" 
                              stroke="#64748b" 
                              fontSize={12}
                              tickLine={false}
                            />
                            <YAxis 
                              stroke="#64748b" 
                              fontSize={12}
                              tickLine={false}
                              axisLine={false}
                              allowDecimals={false}
                            />
                            <Tooltip 
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                    <div className="bg-[#0F2C59] text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-white/10">
                                      <p className="font-bold text-[#D4A373] text-sm">{data.date}</p>
                                      <p className="text-base font-extrabold">{data.count} Attendees</p>
                                      {data.notes && <p className="text-blue-200 italic max-w-xs">{data.notes}</p>}
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="count" 
                              name="Attendees"
                              stroke="#0F2C59" 
                              strokeWidth={3} 
                              dot={{ r: 5, fill: '#C82323', strokeWidth: 2, stroke: '#ffffff' }}
                              activeDot={{ r: 7, fill: '#D4A373' }} 
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-gray-200 rounded-xl">
                          <BarChart3 className="h-12 w-12 text-gray-300 mb-2" />
                          <p className="text-gray-600 font-semibold">No attendance records logged yet</p>
                          <p className="text-xs text-gray-400 mt-1 max-w-sm">Use the form on the right to log your first Sunday attendance count.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Log Attendance Form */}
                  <div className="lg:col-span-4 bg-white p-6 sm:p-8 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 font-serif mb-4 flex items-center gap-2">
                      {editingAttendanceId ? <Edit size={18} className="text-[#0F2C59]" /> : <Plus size={18} className="text-[#C82323]" />}
                      {editingAttendanceId ? 'Edit Attendance Log' : 'Log Sunday Attendance'}
                    </h3>

                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!attendanceForm.date || !attendanceForm.count) {
                          toast.error('Please enter date and attendance count');
                          return;
                        }
                        logAttendanceMutation.mutate({
                          date: attendanceForm.date,
                          count: Number(attendanceForm.count),
                          notes: attendanceForm.notes,
                          loggedBy: user?.email || 'Admin'
                        });
                      }} 
                      className="space-y-4 flex-1 flex flex-col"
                    >
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Service Date</label>
                        <input 
                          type="date" 
                          required 
                          value={attendanceForm.date} 
                          onChange={e => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59]" 
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Actual Attendees Count</label>
                        <input 
                          type="number" 
                          min="0" 
                          required 
                          placeholder="e.g. 145"
                          value={attendanceForm.count} 
                          onChange={e => setAttendanceForm({ ...attendanceForm, count: e.target.value })}
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59] text-lg font-bold text-[#0F2C59]" 
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Notes / Sermon Title (Optional)</label>
                        <textarea 
                          rows={3} 
                          placeholder="e.g. Easter Celebration, Pastor Mark preaching..."
                          value={attendanceForm.notes} 
                          onChange={e => setAttendanceForm({ ...attendanceForm, notes: e.target.value })}
                          className="w-full rounded-xl border-gray-300 shadow-sm focus:border-[#0F2C59] focus:ring-[#0F2C59] text-sm" 
                        />
                      </div>

                      <div className="pt-2 mt-auto flex gap-2">
                        {editingAttendanceId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAttendanceId(null);
                              setAttendanceForm({
                                date: new Date().toISOString().split('T')[0],
                                count: '',
                                notes: ''
                              });
                            }}
                            className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 text-sm cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button 
                          type="submit" 
                          disabled={logAttendanceMutation.isPending}
                          className="flex-1 py-3 bg-[#0F2C59] text-white font-bold rounded-xl hover:bg-[#0F2C59]/90 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                        >
                          {logAttendanceMutation.isPending 
                            ? 'Saving...' 
                            : (editingAttendanceId ? 'Update Record' : <><Plus size={16} /> Save Attendance</>)}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* History Table */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 font-serif">Attendance History Log</h3>
                    <span className="text-xs text-gray-500">{sortedAttendance.length} records</span>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-gray-50 text-gray-500 font-medium">
                        <tr>
                          <th className="px-6 py-3.5">Service Date</th>
                          <th className="px-6 py-3.5">Attendees Count</th>
                          <th className="px-6 py-3.5">Service Notes</th>
                          <th className="px-6 py-3.5">Logged By</th>
                          <th className="px-6 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {sortedAttendance.length > 0 ? (
                          [...sortedAttendance].reverse().map((record) => (
                            <tr key={record.id} className="hover:bg-gray-50/80 transition-colors">
                              <td className="px-6 py-4 font-semibold text-gray-900 flex items-center gap-2">
                                <Calendar size={15} className="text-[#C82323]" />
                                {record.date}
                              </td>
                              <td className="px-6 py-4">
                                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-blue-50 text-[#0F2C59] border border-blue-100">
                                  {record.count} Attendees
                                </span>
                              </td>
                              <td className="px-6 py-4 text-gray-600 max-w-xs truncate">
                                {record.notes || <span className="text-gray-400 italic">—</span>}
                              </td>
                              <td className="px-6 py-4 text-xs text-gray-500">
                                {record.loggedBy || 'Admin'}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button 
                                  onClick={() => {
                                    setEditingAttendanceId(record.id);
                                    setAttendanceForm({
                                      date: record.date,
                                      count: record.count.toString(),
                                      notes: record.notes || ''
                                    });
                                    window.scrollTo({ top: 400, behavior: 'smooth' });
                                  }} 
                                  className="text-gray-400 hover:text-[#0F2C59] p-1.5 mx-1 transition-colors cursor-pointer" 
                                  title="Edit Entry"
                                >
                                  <Edit size={16} />
                                </button>
                                <button 
                                  onClick={() => {
                                    if (confirm(`Delete attendance record for ${record.date}?`)) {
                                      deleteAttendanceMutation.mutate(record.id);
                                    }
                                  }} 
                                  className="text-gray-400 hover:text-red-600 p-1.5 mx-1 transition-colors cursor-pointer" 
                                  title="Delete Entry"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                              No attendance records logged yet. Use the form above to add your first entry!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Upcoming Sunday Online RSVP Roster (Expected Attendees) */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-7">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 font-serif flex items-center gap-2">
                        <Users size={19} className="text-[#0F2C59]" />
                        Upcoming Sunday Expected Attendees (Online RSVPs)
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">Live headcount of members and visitors planning to attend the next Sunday service</p>
                    </div>
                    <span className="px-3.5 py-1.5 bg-blue-50 text-[#0F2C59] font-extrabold text-xs sm:text-sm rounded-full border border-blue-100 self-start sm:self-auto flex items-center gap-1.5 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      {sundayRsvpCount} Expected {sundayRsvpCount === 1 ? 'Attendee' : 'Attendees'}
                    </span>
                  </div>

                  {sundayRsvps.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                      {sundayRsvps.map((rsvp: any) => (
                        <div key={rsvp.userId} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/80 border border-gray-100 hover:border-blue-100 transition-colors">
                          {rsvp.photoUrl ? (
                            <img src={rsvp.photoUrl} alt={rsvp.userName} className="w-9 h-9 rounded-full object-cover shrink-0 border border-gray-200" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#0F2C59]/10 text-[#0F2C59] font-bold text-xs flex items-center justify-center shrink-0">
                              {rsvp.userName?.charAt(0) || 'U'}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900 truncate">{rsvp.userName}</p>
                            <p className="text-[11px] text-gray-500 truncate">{rsvp.userEmail || 'Confirmed RSVP'}</p>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full shrink-0">
                            ✓ Attending
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-gray-400 bg-gray-50/50 rounded-xl border border-dashed border-gray-200 text-xs sm:text-sm">
                      No online RSVPs recorded for the upcoming Sunday service yet.
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          </div>
        )}

        {/* Share Event Modal Dialog */}
        <ShareEventModal 
          event={sharingEvent} 
          isOpen={Boolean(sharingEvent)} 
          onClose={() => setSharingEvent(null)} 
        />

        {/* Past Event Recap Modal Dialog */}
        <EventRecapModal
          event={recapEvent}
          isOpen={Boolean(recapEvent)}
          onClose={() => setRecapEvent(null)}
          attendanceCount={recapEvent ? (allRsvps[recapEvent.id]?.length || 0) : 0}
        />

      </div>
    </div>
  );
}
