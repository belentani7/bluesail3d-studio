export type BrandMode = 'catamaran' | 'despedidas';

export type LocaleCode = 'es' | 'ca' | 'en' | 'fr' | 'de' | 'it' | 'pt' | 'nl' | 'ru' | 'pl';

export type VesselStatus = 'available' | 'maintenance';

export type BookingKind = 'inquiry' | 'request' | 'confirmed';

export type DurationKey =
  | 'shared_3h'
  | 'shared_4h_party'
  | 'half_day'
  | 'full_day'
  | 'sunset_2h'
  | 'weekend';

export type GpuQualityMode = 'auto' | 'high' | 'balanced' | 'eco';

export type CatamaranVariant = 'charter_maxi' | 'flybridge_cruiser';

export interface Vessel {
  id: string;
  name: string;
  brandFit: BrandMode[];
  category: 'shared' | 'private' | 'party' | 'corporate';
  year: number;
  loa: string;
  beam: string;
  maxGuests: number;
  cabins: number;
  homePorts: string[];
  sharedTicketPrice: number;
  privateHalfDayPrice: number;
  privateFullDayPrice: number;
  status: VesselStatus;
  exteriorImg: string;
  deckImg: string;
  isIllustrativeMedia: boolean;
  accessibilityNote: Record<LocaleCode, string>;
  includedSummary: Record<LocaleCode, string[]>;
  description: Record<LocaleCode, string>;
}

export interface ExperienceItem {
  id: string;
  brand: BrandMode;
  category: string;
  categoryLabel: Record<LocaleCode, string>;
  durationLabel: Record<LocaleCode, string>;
  minGuests: number;
  maxGuests: number;
  priceFrom: number;
  pricingUnit: 'person' | 'group';
  img: string;
  title: Record<LocaleCode, string>;
  summary: Record<LocaleCode, string>;
  highlights: Record<LocaleCode, string[]>;
  defaultDuration: DurationKey;
  recommendedVesselId: string;
}

export interface BoardingPort {
  id: string;
  name: string;
  locality: string;
  pierLabel: string;
  coordinates: string;
  lat: number;
  lng: number;
  svgX: number;
  svgY: number;
  schedules: string[];
  mapsUrl: string;
  parkingNote: Record<LocaleCode, string>;
}

export interface RouteItinerary {
  id: string;
  name: Record<LocaleCode, string>;
  fromPortId: string;
  waypoints: string[];
  nauticalMiles: number;
  durationHours: string;
  recommendedVesselId: string;
  img: string;
  description: Record<LocaleCode, string>;
  svgPathD: string;
}

export interface BookingInput {
  brand: BrandMode;
  bookingKind: BookingKind;
  serviceId: string;
  vesselId: string;
  portId: string;
  date: string;
  timeSlot: string;
  duration: DurationKey;
  adults: number;
  minors: number;
  extras: {
    catering: boolean;
    openBar: boolean;
    djSound: boolean;
    waterToys: boolean;
    transfer: boolean;
  };
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  notes: string;
}

export interface QuoteBreakdown {
  vessel: Vessel;
  totalGuests: number;
  isPerPerson: boolean;
  unitRate: number;
  baseAmount: number;
  extrasAmount: number;
  portAndSafetyFee: number;
  subtotal: number;
  vatAmount: number;
  totalEstimate: number;
  depositAmount: number;
  capacityExceeded: boolean;
  historicalRateNote: string;
}

export interface BookingRecord extends BookingInput {
  id: string;
  vesselName: string;
  portName: string;
  totalGuests: number;
  totalEstimate: number;
  depositAmount: number;
  status: 'pending_review' | 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface SiteSettings {
  sharedAdultFare: number;
  sharedMinorFare: number;
  historicalReferenceNote: string;
  whatsappNumber: string;
  officePhoneBlanes: string;
  officePhoneLloret: string;
  contactEmail: string;
  officeAddress: string;
  googleReviewsRating: string;
  googleReviewsUrl: string;
  officialBookingEngineUrl: string;
  bookingProviderName: string;
  weatherAdvisory: string;
  seasonActive: string;
}

export interface GuestReview {
  id: string;
  rating: number;
  tripTag: Record<LocaleCode, string>;
  quote: Record<LocaleCode, string>;
  verifiedChannel: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  category: 'vessels' | 'party' | 'coves' | 'dining';
  vesselId: string;
  brand: BrandMode | 'both';
  title: Record<LocaleCode, string>;
  caption: Record<LocaleCode, string>;
}

export interface AgentAction {
  type:
    | 'switch_brand_mode'
    | 'configure_booking_quote'
    | 'focus_nautical_route'
    | 'open_vessel_sheet'
    | 'prepare_whatsapp_quote'
    | 'open_gallery_spotlight'
    | 'recommend_best_pack'
    | 'switch_3d_stage'
    | 'create_draft_proforma';
  payload: Record<string, unknown>;
  label: string;
}

export type AgentBehaviorPhase = 'reading' | 'checking_tools' | 'writing' | 'pausing';

export type AgentStreamEvent =
  | { type: 'status'; phase: AgentBehaviorPhase; detail?: string }
  | { type: 'actions'; actions: AgentAction[] }
  | { type: 'chunk'; text: string }
  | {
      type: 'done';
      reply: string;
      actions: AgentAction[];
      proactiveSuggestions: string[];
    }
  | { type: 'error'; error: string; statusCode?: number };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actions?: AgentAction[];
  proactiveSuggestions?: string[];
  interrupted?: boolean;
}
