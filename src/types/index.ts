export type SeriesType = 
  | 'MANGA'
  | 'MANHWA'
  | 'MANHUA'
  | 'WEBTOON'
  | 'HQ'
  | 'COMIC'
  | 'GRAPHIC_NOVEL'
  | 'OTHER';

export type SeriesStatus = 'ONGOING' | 'COMPLETED' | 'HIATUS' | 'CANCELLED';

export type PublicationStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export type ReadingDirection = 'RTL' | 'LTR' | 'VERTICAL' | 'AUTO';

export type ReaderMode = 'PAGE' | 'DOUBLE_PAGE' | 'VERTICAL' | 'WEBTOON' | 'AUTO';

export type AgeRating = 'LIVRE' | '12+' | '14+' | '16+' | '18+';

export type UserRole = 'SUPER_ADMIN' | 'EDITOR' | 'MODERATOR' | 'ANALYST' | 'READER';

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | 'SUSPENDED';

export type LibraryStatus = 'READING' | 'WANT_TO_READ' | 'COMPLETED' | 'ON_HOLD' | 'DROPPED';

export type UploadFormat = 'PDF' | 'CBZ' | 'CBR' | 'CB7' | 'EPUB' | 'ZIP' | 'IMAGES';

export type ProcessingStatus = 'UPLOADED' | 'VALIDATING' | 'PROCESSING' | 'READY' | 'FAILED' | 'CANCELLED';

export type SuggestionStatus = 
  | 'RECEIVED'
  | 'UNDER_REVIEW'
  | 'PLANNED'
  | 'IN_DEVELOPMENT'
  | 'TESTING'
  | 'IMPLEMENTED'
  | 'DECLINED'
  | 'DUPLICATE';

export type SuggestionCategory = 
  | 'NEW_FEATURE'
  | 'APP_IMPROVEMENT'
  | 'READER_IMPROVEMENT'
  | 'WEB_IMPROVEMENT'
  | 'BUG'
  | 'CONTENT_TYPE'
  | 'SERIES_SUGGESTION'
  | 'OTHER';

export interface PageItem {
  id: string;
  chapter_id: string;
  page_number: number;
  storage_path: string;
  image_url: string;
  width: number;
  height: number;
  format: string;
  file_size: number;
  checksum: string;
  created_at: string;
}

export interface Chapter {
  id: string;
  series_id: string;
  number: number;
  title: string;
  order: number;
  status: PublicationStatus;
  scheduled_at?: string;
  published_at?: string;
  created_at: string;
  updated_at: string;
  page_count: number;
  pages: PageItem[];
  views_count: number;
  comments_count: number;
  description?: string;
}

export interface Series {
  id: string;
  title: string;
  alternative_titles: string[];
  description: string;
  cover_url: string;
  banner_url?: string;
  type: SeriesType;
  genres: string[];
  tags: string[];
  author: string;
  artist: string;
  status: SeriesStatus;
  publication_status: PublicationStatus;
  age_rating: AgeRating;
  reading_direction: ReadingDirection;
  reader_mode: ReaderMode;
  year: number;
  publication_date: string;
  created_at: string;
  updated_at: string;
  
  // Aggregated Stats
  rating_avg: number;
  rating_count: number;
  readers_count: number;
  active_readers_count: number;
  want_to_read_count: number;
  completed_count: number;
  views_total: number;
  chapters_count: number;
  source_license?: string;
  admin_notes?: string;
  score?: number;
  views_count?: number;
  synopsis?: string;
}

export interface ProcessingJob {
  upload_id: string;
  series_id: string;
  chapter_id?: string;
  chapter_number?: number;
  chapter_title?: string;
  original_filename: string;
  original_format: UploadFormat;
  file_size: number;
  page_count: number;
  processing_status: ProcessingStatus;
  progress_pct: number;
  stage_message: string;
  processing_started_at: string;
  processing_finished_at?: string;
  error?: string;
  created_by: string;
  extracted_pages?: PageItem[];
}

export type VisibilityLevel = 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';

export interface UserVisibilitySettings {
  activity: VisibilityLevel;
  library: VisibilityLevel;
  stats: VisibilityLevel;
  history: VisibilityLevel;
  reviews: VisibilityLevel;
  followers: VisibilityLevel;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar_url: string;
  banner_url?: string;
  banner_type?: 'CUSTOM' | 'LIBRARY_SERIES' | 'AUTO_LIBRARY' | 'DEFAULT';
  banner_series_id?: string;
  bio?: string;
  role: UserRole;
  status: UserStatus;
  platform: 'Android APK' | 'Web Desktop' | 'Web Mobile' | 'iOS Beta';
  app_version: string;
  created_at: string;
  joined_at: string;
  last_active_at: string;
  is_private: boolean;
  visibility_settings?: UserVisibilitySettings;
  series_started_count: number;
  series_completed_count: number;
  chapters_read_count: number;
  comments_count: number;
  reports_received_count: number;
  is_verified?: boolean;
  blocked_reason?: string;
}

export interface ReadingProgress {
  id: string;
  user_id: string;
  series_id: string;
  chapter_id: string;
  page: number;
  scroll_position: number;
  percentage: number;
  completed: boolean;
  started_at: string;
  last_read_at: string;
  completed_at?: string;
  device: string;
}

export interface LibraryItem {
  id: string;
  user_id: string;
  series_id: string;
  status: LibraryStatus;
  is_favorite: boolean;
  added_at: string;
  updated_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  series_id: string;
  chapter_id: string;
  chapter_number: number;
  page_number: number;
  note?: string;
  created_at: string;
  page_image_url?: string;
  series_title?: string;
  chapter_title?: string;
}

export interface Comment {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string;
  user_role?: UserRole;
  series_id: string;
  chapter_id?: string;
  parent_id?: string;
  text: string;
  is_spoiler: boolean;
  is_official: boolean;
  likes_count: number;
  user_has_liked?: boolean;
  moderation_status: 'APPROVED' | 'PENDING' | 'HIDDEN' | 'DELETED';
  created_at: string;
  updated_at?: string;
  replies?: Comment[];
}

export interface ModerationReport {
  id: string;
  reporter_id: string;
  reporter_name: string;
  target_type: 'COMMENT' | 'USER' | 'SERIES';
  target_id: string;
  target_preview: string;
  reason: 'SPOILER' | 'SPAM' | 'OFFENSIVE' | 'HARASSMENT' | 'INAPPROPRIATE' | 'OTHER';
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  created_at: string;
  resolution_notes?: string;
}

export interface Suggestion {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string;
  type: SuggestionCategory;
  title: string;
  description: string;
  status: SuggestionStatus;
  votes_count: number;
  user_has_voted?: boolean;
  admin_response?: string;
  is_pinned?: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  admin_user_id: string;
  admin_name: string;
  action: string;
  entity_type: 'SERIES' | 'CHAPTER' | 'PAGE' | 'USER' | 'COMMENT' | 'SUGGESTION' | 'SETTINGS';
  entity_id: string;
  entity_name: string;
  before_data?: any;
  after_data?: any;
  created_at: string;
  ip_hash: string;
}

export interface FeatureFlags {
  comments_enabled: boolean;
  offline_cache_enabled: boolean;
  bookmarks_enabled: boolean;
  recommendations_enabled: boolean;
  suggestions_enabled: boolean;
  new_reader_engine: boolean;
  spoiler_protection_strict: boolean;
  community_ratings_visible: boolean;
}

export interface ReaderSettings {
  mode: ReaderMode;
  direction: ReadingDirection;
  fit: 'FIT_WIDTH' | 'FIT_HEIGHT' | 'FIT_SCREEN';
  brightness: number; // 50 to 150
  contrast: number; // 50 to 150
  nightFilter: boolean;
  grayscale: boolean;
  invert: boolean;
  amoledBg: boolean;
  pageGap: number; // in px for vertical mode
  zoomScale: number;
}

// --- FILE VALIDATOR TYPES ---
export interface FileValidationResult {
  isValid: boolean;
  hasWarnings: boolean;
  errors: string[];
  warnings: string[];
  detectedFormat: UploadFormat | null;
  mimeType: string;
  sizeInBytes: number;
  formattedSize: string;
  metadata: {
    cleanName: string;
    extension: string;
    isArchive: boolean;
    suggestedChapterNumber?: number;
    suggestedTitle?: string;
    suggestedVolume?: number;
    estimatedPageCount?: number;
  };
}

export interface FileValidatorOptions {
  maxSizeMB?: number;
  warningSizeMB?: number;
  allowedFormats?: UploadFormat[];
}

// --- OFFLINE READING TYPES ---
export interface OfflineChapter {
  id: string;
  series_id: string;
  series_title: string;
  series_cover: string;
  series_type: SeriesType;
  chapter_number: number;
  chapter_title: string;
  page_count: number;
  pages: PageItem[];
  downloaded_at: string;
  size_in_bytes: number;
  formatted_size: string;
}

export interface OfflineSeries {
  series_id: string;
  series_title: string;
  cover_url: string;
  type: SeriesType;
  author: string;
  chapters: OfflineChapter[];
  total_size_bytes: number;
  formatted_size: string;
  last_downloaded_at: string;
}

export interface OfflineStorageStats {
  usedBytes: number;
  quotaBytes: number;
  percentage: number;
  formattedUsed: string;
  usedFormatted?: string;
  formattedQuota: string;
  totalChapters: number;
  totalSeries: number;
  isSimulatedOffline: boolean;
}

// --- RECOMMENDATION TYPES ---
export interface RecommendationScore {
  series: Series;
  score: number; // 0 - 100 affinity %
  matchReasons: string[];
  dominantGenre: string;
  matchedSeriesTitle?: string;
  affinityBadge: 'ALTA AFINIDADE' | 'COMPATÍVEL' | 'EXPLORE NOVO';
}

export interface UserTasteProfile {
  topGenres: { genre: string; weight: number; count: number; percentage?: number }[];
  preferredTypes: { type: string; count: number }[];
  preferredFormats?: string[];
  favoriteAuthors: string[];
  totalReadCount: number;
  completedCount: number;
  completedSeriesCount?: number;
  affinityDescription: string;
}

// --- PUSH NOTIFICATION TYPES ---
export type NotificationType = 
  | 'NEW_CHAPTER' 
  | 'COMMENT_REPLY' 
  | 'COMMENT_LIKE' 
  | 'SUGGESTION_UPDATE' 
  | 'ROADMAP_UPDATE'
  | 'SYSTEM_ANNOUNCEMENT';

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  target_url?: string;
  series_id?: string;
  chapter_id?: string;
  read: boolean;
  is_read?: boolean;
  created_at: string;
  action_label?: string;
}

export interface NotificationPreferences {
  enable_push: boolean;
  new_chapters: boolean;
  comment_replies: boolean;
  comment_likes: boolean;
  community_suggestions: boolean;
  editorial_announcements: boolean;
  sound_enabled: boolean;
}

// ========================================================
// --- SÖGA READER PROFILE ("VIDA DO LEITOR") TYPES ---
// ========================================================

export type BadgeCategory = 
  | 'FIRST' 
  | 'READING' 
  | 'LIBRARY' 
  | 'COMMUNITY' 
  | 'DISCOVERY' 
  | 'CONSISTENCY' 
  | 'TIME' 
  | 'COLLECTOR' 
  | 'SPECIAL';

export type BadgeTier = 'COMUM' | 'INCOMUM' | 'RARO' | 'EPICO' | 'LENDARIO';

export interface Badge {
  id: string;
  code: string;
  name: string;
  description: string;
  category: BadgeCategory | string;
  icon: string; // Lucide icon name or emoji
  requirement_type: string;
  requirement_value: number;
  is_active: boolean;
  created_at: string;
  tier?: BadgeTier;
  criteria_description?: string;
  rarity_percentage?: number;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  metadata?: Record<string, any>;
}

export type ActivityEventType =
  | 'CHAPTER_COMPLETED'
  | 'SERIES_STARTED'
  | 'SERIES_ADDED'
  | 'SERIES_FAVORITED'
  | 'SERIES_COMPLETED'
  | 'RATING_CREATED'
  | 'COMMENT_CREATED'
  | 'LIST_CREATED'
  | 'BADGE_EARNED'
  | 'JOINED_SOGA'
  | 'FIRST_LIBRARY_ITEM'
  | 'FIRST_CHAPTER_READ'
  | 'FIRST_RATING'
  | 'FIRST_COMMENT'
  | 'FIRST_COMPLETION'
  | 'READING_MILESTONE'
  | 'FIRST_LIST';

export interface ProfileActivity {
  id: string;
  user_id: string;
  event_type: ActivityEventType;
  entity_type: 'series' | 'chapter' | 'badge' | 'collection' | 'comment' | 'user';
  entity_id: string;
  metadata: {
    title?: string;
    chapter_number?: number;
    chapter_title?: string;
    cover_url?: string;
    rating?: number;
    comment_text?: string;
    badge_name?: string;
    badge_icon?: string;
    collection_name?: string;
    milestone_count?: number;
    [key: string]: any;
  };
  created_at: string;
  visibility: VisibilityLevel;
}

export type CollectionSortMode = 'MANUAL' | 'RECENT' | 'OLDEST' | 'ALPHA';
export type CollectionCoverType = 'SERIES' | 'FIRST_SERIES' | 'AUTO_COMPOSITION' | 'CUSTOM';

export interface CollectionItem {
  id: string;
  collection_id: string;
  series_id: string;
  position: number;
  added_at: string;
}

export interface Collection {
  id: string;
  user_id: string;
  name: string;
  description: string;
  cover_type: CollectionCoverType;
  cover_series_id?: string;
  cover_image_path?: string;
  visibility: VisibilityLevel;
  sort_mode: CollectionSortMode;
  items: CollectionItem[];
  created_at: string;
  updated_at: string;
}

export interface FollowRelationship {
  id: string;
  follower_id: string;
  target_user_id: string;
  created_at: string;
}

export type FollowRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface FollowRequest {
  id: string;
  requester_id: string;
  target_user_id: string;
  status: FollowRequestStatus;
  created_at: string;
  updated_at: string;
}

export interface ReaderDetailedStats {
  // Reading
  chapters_read: number;
  pages_read: number;
  series_started: number;
  series_completed: number;
  series_on_hold: number;
  series_dropped: number;
  estimated_reading_hours: number;
  active_days_count: number;
  current_reading_streak: number;
  longest_reading_streak: number;
  
  // Library
  library_total: number;
  favorites_count: number;
  want_to_read_count: number;
  
  // Community
  comments_count: number;
  ratings_count: number;
  lists_count: number;
  badges_earned_count: number;
  followers_count: number;
  following_count: number;
  
  // Distributions
  top_genres: { genre: string; count: number; percentage: number }[];
  formats_distribution: { type: SeriesType; count: number; percentage: number }[];
  most_read_authors: { author: string; count: number }[];
  most_read_artists: { artist: string; count: number }[];
  
  // Temporal Activity
  activity_by_year: { year: number; chapters: number; works: number }[];
  activity_by_month: { month: string; chapters: number }[];
  activity_by_day_of_week: { day: string; chapters: number }[];
  activity_by_hour: { hour: string; count: number }[];
  
  // Era do Leitor (Annual Retrospective)
  annual_eras: {
    year: number;
    title: string;
    chapters_read: number;
    series_started: number;
    series_completed: number;
    badges_earned: number;
    top_genre: string;
    top_format: SeriesType;
    highlight: string;
  }[];
}

export interface ShareCardPayload {
  type: 'COMPLETED_SERIES' | 'BADGE_UNLOCKED' | 'ANNUAL_RECAP' | 'READING_PROGRESS';
  title: string;
  subtitle: string;
  badgeCode?: string;
  badgeName?: string;
  seriesTitle?: string;
  seriesCover?: string;
  rating?: number;
  chaptersCount?: number;
  year?: number;
  userName: string;
  userAvatar: string;
  accentColor?: string;
  dateStr: string;
}

export interface SeriesRating {
  id: string;
  series_id: string;
  user_id: string;
  rating: number; // 1 to 5
  created_at: string;
  updated_at: string;
}

export interface UserDataExport {
  export_version: string;
  exported_at: string;
  app: string;
  user: UserProfile;
  reading_progress: ReadingProgress[];
  library: LibraryItem[];
  bookmarks: Bookmark[];
  ratings: SeriesRating[];
  badges: UserBadge[];
  collections: Collection[];
  summary: {
    total_progress_records: number;
    total_library_items: number;
    total_bookmarks: number;
    total_ratings: number;
    total_badges: number;
  };
}


