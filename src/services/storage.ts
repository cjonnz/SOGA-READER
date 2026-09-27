import { 
  Series, 
  Chapter, 
  PageItem, 
  UserProfile, 
  ReadingProgress, 
  LibraryItem, 
  Comment, 
  ModerationReport, 
  Suggestion, 
  AuditLog, 
  FeatureFlags,
  ProcessingJob,
  PublicationStatus,
  UserRole,
  UserStatus,
  SuggestionStatus,
  UploadFormat,
  Bookmark,
  OfflineChapter,
  OfflineSeries,
  OfflineStorageStats,
  AppNotification,
  NotificationPreferences,
  NotificationType,
  Badge,
  UserBadge,
  ProfileActivity,
  ActivityEventType,
  Collection,
  CollectionItem,
  CollectionCoverType,
  CollectionSortMode,
  FollowRelationship,
  FollowRequest,
  FollowRequestStatus,
  ReaderDetailedStats,
  VisibilityLevel,
  SeriesRating,
  UserDataExport
} from '../types';
import { supabase } from './supabase';
import { 
  INITIAL_SERIES, 
  INITIAL_CHAPTERS, 
  INITIAL_USERS, 
  INITIAL_PROGRESS, 
  INITIAL_LIBRARY, 
  INITIAL_COMMENTS, 
  INITIAL_SUGGESTIONS, 
  INITIAL_REPORTS, 
  INITIAL_AUDIT_LOGS, 
  INITIAL_PROCESSING_JOBS, 
  INITIAL_FEATURE_FLAGS,
  INITIAL_OFFLINE_CHAPTERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_NOTIFICATION_PREFS,
  INITIAL_BADGES,
  INITIAL_USER_BADGES,
  INITIAL_COLLECTIONS,
  INITIAL_FOLLOWERS,
  INITIAL_FOLLOW_REQUESTS,
  INITIAL_PROFILE_ACTIVITIES,
  createPages
} from './mockData';

const STORAGE_KEYS = {
  SERIES: 'soga_db_series',
  CHAPTERS: 'soga_db_chapters',
  USERS: 'soga_db_users',
  PROGRESS: 'soga_db_progress',
  LIBRARY: 'soga_db_library',
  COMMENTS: 'soga_db_comments',
  SUGGESTIONS: 'soga_db_suggestions',
  REPORTS: 'soga_db_reports',
  AUDIT: 'soga_db_audit',
  JOBS: 'soga_db_jobs',
  FLAGS: 'soga_db_flags',
  BOOKMARKS: 'soga_db_bookmarks',
  CURRENT_USER_ID: 'soga_current_user_id',
  OFFLINE_CHAPTERS: 'soga_db_offline_chapters',
  NOTIFICATIONS: 'soga_db_notifications',
  NOTIFICATION_PREFS: 'soga_db_notification_prefs',
  SIMULATED_OFFLINE: 'soga_db_simulated_offline',
  BADGES: 'soga_db_badges',
  USER_BADGES: 'soga_db_user_badges',
  COLLECTIONS: 'soga_db_collections',
  FOLLOWERS: 'soga_db_followers',
  FOLLOW_REQUESTS: 'soga_db_follow_requests',
  ACTIVITIES: 'soga_db_activities',
  RATINGS: 'soga_db_ratings',
};

class SogaStorageService {
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.initDefaults();
    this.syncWithSupabase();
  }

  private initDefaults() {
    // 🛡️ LIMPEZA DE DADOS MOCK / FICTÍCIOS & CONEXÃO REAL SUPABASE
    const cleanFlag = localStorage.getItem('soga_clean_mock_supabase_v2');
    if (!cleanFlag) {
      localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CHAPTERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.SUGGESTIONS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify([]));
      localStorage.setItem('soga_clean_mock_supabase_v2', 'true');
    }

    if (!localStorage.getItem(STORAGE_KEYS.SERIES)) {
      localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.CHAPTERS)) {
      localStorage.setItem(STORAGE_KEYS.CHAPTERS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    } else {
      // Sync admin email to jonjoaoneves@gmail.com if not present
      try {
        const rawUsers = localStorage.getItem(STORAGE_KEYS.USERS);
        if (rawUsers) {
          const users: UserProfile[] = JSON.parse(rawUsers);
          let modified = false;
          users.forEach(u => {
            if (u.id === 'usr-admin-01' && u.email !== 'jonjoaoneves@gmail.com') {
              u.email = 'jonjoaoneves@gmail.com';
              modified = true;
            }
          });
          if (modified) {
            localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
          }
        }
      } catch (e) {
        // ignore
      }
    }
    if (!localStorage.getItem(STORAGE_KEYS.PROGRESS)) {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(INITIAL_PROGRESS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LIBRARY)) {
      localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(INITIAL_LIBRARY));
    }
    if (!localStorage.getItem(STORAGE_KEYS.COMMENTS)) {
      localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(INITIAL_COMMENTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SUGGESTIONS)) {
      localStorage.setItem(STORAGE_KEYS.SUGGESTIONS, JSON.stringify(INITIAL_SUGGESTIONS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.REPORTS)) {
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(INITIAL_REPORTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.AUDIT)) {
      localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(INITIAL_AUDIT_LOGS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.JOBS)) {
      localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(INITIAL_PROCESSING_JOBS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.FLAGS)) {
      localStorage.setItem(STORAGE_KEYS.FLAGS, JSON.stringify(INITIAL_FEATURE_FLAGS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.BOOKMARKS)) {
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID)) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, 'usr-admin-01');
    }
    if (!localStorage.getItem(STORAGE_KEYS.OFFLINE_CHAPTERS)) {
      localStorage.setItem(STORAGE_KEYS.OFFLINE_CHAPTERS, JSON.stringify(INITIAL_OFFLINE_CHAPTERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATION_PREFS)) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATION_PREFS, JSON.stringify(INITIAL_NOTIFICATION_PREFS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.BADGES)) {
      localStorage.setItem(STORAGE_KEYS.BADGES, JSON.stringify(INITIAL_BADGES));
    } else {
      try {
        const rawBadges = localStorage.getItem(STORAGE_KEYS.BADGES);
        if (rawBadges) {
          const stored: Badge[] = JSON.parse(rawBadges);
          // Update tiers and add any missing badges
          let updated = false;
          INITIAL_BADGES.forEach(initB => {
            const match = stored.find(s => s.id === initB.id);
            if (!match) {
              stored.push(initB);
              updated = true;
            } else if (!match.tier || match.tier !== initB.tier) {
              match.tier = initB.tier;
              updated = true;
            }
          });
          if (updated) {
            localStorage.setItem(STORAGE_KEYS.BADGES, JSON.stringify(stored));
          }
        }
      } catch (e) {
        // ignore
      }
    }
    if (!localStorage.getItem(STORAGE_KEYS.USER_BADGES)) {
      localStorage.setItem(STORAGE_KEYS.USER_BADGES, JSON.stringify(INITIAL_USER_BADGES));
    }
    if (!localStorage.getItem(STORAGE_KEYS.COLLECTIONS)) {
      localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(INITIAL_COLLECTIONS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.FOLLOWERS)) {
      localStorage.setItem(STORAGE_KEYS.FOLLOWERS, JSON.stringify(INITIAL_FOLLOWERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.FOLLOW_REQUESTS)) {
      localStorage.setItem(STORAGE_KEYS.FOLLOW_REQUESTS, JSON.stringify(INITIAL_FOLLOW_REQUESTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.ACTIVITIES)) {
      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(INITIAL_PROFILE_ACTIVITIES));
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public async syncWithSupabase(): Promise<void> {
    try {
      // 1. Tenta carregar obras da tabela 'series' do Supabase
      const { data: sData, error: sErr } = await supabase.from('series').select('*');
      if (!sErr && Array.isArray(sData)) {
        localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify(sData));
      }

      // 2. Tenta carregar capítulos da tabela 'chapters' do Supabase
      const { data: cData, error: cErr } = await supabase.from('chapters').select('*');
      if (!cErr && Array.isArray(cData)) {
        localStorage.setItem(STORAGE_KEYS.CHAPTERS, JSON.stringify(cData));
      }

      this.notify();
    } catch (err) {
      console.warn('SÖGA Supabase sync note:', err);
    }
  }

  // --- CURRENT USER ---
  public getCurrentUser(): UserProfile {
    try {
      const id = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID) || 'usr-admin-01';
      const users = this.getUsers();
      return users.find((u) => u.id === id) || users[0] || INITIAL_USERS[0];
    } catch {
      return INITIAL_USERS[0];
    }
  }

  public setCurrentUser(id: string) {
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, id);
      this.notify();
    } catch {
      // ignore in safe mode
    }
  }

  // --- SERIES ---
  public getSeries(): Series[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SERIES);
    if (!raw) return INITIAL_SERIES;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      return INITIAL_SERIES;
    } catch {
      return INITIAL_SERIES;
    }
  }

  public getSeriesById(id: string): Series | undefined {
    return this.getSeries().find((s) => s.id === id);
  }

  public saveSeries(series: Series) {
    const all = this.getSeries();
    const idx = all.findIndex((s) => s.id === series.id);
    const before = idx >= 0 ? all[idx] : null;

    if (idx >= 0) {
      all[idx] = { ...series, updated_at: new Date().toISOString() };
    } else {
      all.unshift({
        ...series,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify(all));

    this.logAudit({
      action: idx >= 0 ? 'UPDATED_SERIES' : 'CREATED_SERIES',
      entity_type: 'SERIES',
      entity_id: series.id,
      entity_name: series.title,
      before_data: before,
      after_data: series,
    });

    this.notify();
  }

  public setSeriesPublicationStatus(id: string, status: PublicationStatus) {
    const all = this.getSeries();
    const s = all.find((item) => item.id === id);
    if (!s) return;
    const oldStatus = s.publication_status;
    s.publication_status = status;
    s.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify(all));

    this.logAudit({
      action: `STATUS_CHANGE_${status}`,
      entity_type: 'SERIES',
      entity_id: id,
      entity_name: s.title,
      before_data: { publication_status: oldStatus },
      after_data: { publication_status: status },
    });

    this.notify();
  }

  // --- CHAPTERS ---
  public getChapters(seriesId?: string): Chapter[] {
    const raw = localStorage.getItem(STORAGE_KEYS.CHAPTERS);
    let list: Chapter[] = INITIAL_CHAPTERS;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      } catch {}
    }
    return seriesId ? list.filter((c) => c.series_id === seriesId) : list;
  }

  public getChapterById(id: string): Chapter | undefined {
    return this.getChapters().find((c) => c.id === id);
  }

  public saveChapter(chapter: Chapter) {
    const all = this.getChapters();
    const idx = all.findIndex((c) => c.id === chapter.id);
    const before = idx >= 0 ? all[idx] : null;

    if (idx >= 0) {
      all[idx] = { ...chapter, updated_at: new Date().toISOString() };
    } else {
      all.push({
        ...chapter,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    localStorage.setItem(STORAGE_KEYS.CHAPTERS, JSON.stringify(all));

    // Update series chapters_count
    const seriesList = this.getSeries();
    const targetSeries = seriesList.find((s) => s.id === chapter.series_id);
    if (targetSeries) {
      targetSeries.chapters_count = all.filter((c) => c.series_id === chapter.series_id).length;
      targetSeries.updated_at = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify(seriesList));
    }

    this.logAudit({
      action: idx >= 0 ? 'UPDATED_CHAPTER' : 'CREATED_CHAPTER',
      entity_type: 'CHAPTER',
      entity_id: chapter.id,
      entity_name: `Capítulo ${chapter.number} — ${chapter.title}`,
      before_data: before,
      after_data: chapter,
    });

    this.notify();
  }

  public setChapterPublicationStatus(id: string, status: PublicationStatus, scheduledAt?: string) {
    const all = this.getChapters();
    const c = all.find((item) => item.id === id);
    if (!c) return;
    const oldStatus = c.status;
    c.status = status;
    c.updated_at = new Date().toISOString();
    if (status === 'PUBLISHED') {
      c.published_at = new Date().toISOString();
    }
    if (status === 'SCHEDULED' && scheduledAt) {
      c.scheduled_at = scheduledAt;
    }
    localStorage.setItem(STORAGE_KEYS.CHAPTERS, JSON.stringify(all));

    this.logAudit({
      action: `CHAPTER_${status}`,
      entity_type: 'CHAPTER',
      entity_id: id,
      entity_name: `Capítulo ${c.number}`,
      before_data: { status: oldStatus },
      after_data: { status, scheduled_at: c.scheduled_at, published_at: c.published_at },
    });

    this.notify();
  }

  // --- UPLOAD & PROCESSING PIPELINE ---
  public getProcessingJobs(): ProcessingJob[] {
    const raw = localStorage.getItem(STORAGE_KEYS.JOBS);
    return raw ? JSON.parse(raw) : [];
  }

  public createUploadJob(params: {
    series_id: string;
    chapter_number: number;
    chapter_title: string;
    filename: string;
    format: UploadFormat;
    file_size: number;
    page_count: number;
  }): ProcessingJob {
    const series = this.getSeriesById(params.series_id);
    const seriesTitle = series ? series.title : 'Obra Desconhecida';
    const uploadId = `up-${Date.now().toString().slice(-4)}`;
    const user = this.getCurrentUser();

    // Determine theme based on series type
    const theme = series?.type === 'MANGA' ? 'manga' : series?.type === 'MANHWA' ? 'manhwa' : 'comic';
    const extractedPages = createPages(seriesTitle, `chap-up-${uploadId}`, params.page_count, theme);

    const job: ProcessingJob = {
      upload_id: uploadId,
      series_id: params.series_id,
      chapter_number: params.chapter_number,
      chapter_title: params.chapter_title,
      original_filename: params.filename,
      original_format: params.format,
      file_size: params.file_size,
      page_count: params.page_count,
      processing_status: 'UPLOADED',
      progress_pct: 10,
      stage_message: 'Arquivo recebido na área de upload privado seguro...',
      processing_started_at: new Date().toISOString(),
      created_by: user.name,
      extracted_pages: extractedPages,
    };

    const jobs = this.getProcessingJobs();
    jobs.unshift(job);
    localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs));
    this.notify();

    // Trigger staged pipeline simulation
    this.runPipelineSimulation(uploadId);

    return job;
  }

  private runPipelineSimulation(uploadId: string) {
    // Stage 1: VALIDATING
    setTimeout(() => {
      this.updateJobStage(uploadId, 'VALIDATING', 35, 'Validação de MIME type, checksum e contagem de páginas...');
    }, 900);

    // Stage 2: PROCESSING (Extraction & Normalization)
    setTimeout(() => {
      this.updateJobStage(uploadId, 'PROCESSING', 70, 'Extraindo páginas, gerando normalização WebP e miniaturas...');
    }, 2200);

    // Stage 3: READY
    setTimeout(() => {
      this.updateJobStage(uploadId, 'READY', 100, 'Processamento concluído. Páginas prontas para revisão e publicação.', true);
    }, 3800);
  }

  private updateJobStage(uploadId: string, status: ProcessingJob['processing_status'], progress: number, message: string, finished = false) {
    const jobs = this.getProcessingJobs();
    const job = jobs.find((j) => j.upload_id === uploadId);
    if (!job) return;
    job.processing_status = status;
    job.progress_pct = progress;
    job.stage_message = message;
    if (finished) {
      job.processing_finished_at = new Date().toISOString();
    }
    localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs));
    this.notify();
  }

  public publishJobAsChapter(uploadId: string): Chapter | null {
    const jobs = this.getProcessingJobs();
    const job = jobs.find((j) => j.upload_id === uploadId);
    if (!job || !job.extracted_pages || job.processing_status !== 'READY') return null;

    const newChapterId = `chap-${job.series_id.replace('soga-', '')}-${String(job.chapter_number).padStart(3, '0')}`;
    const newChapter: Chapter = {
      id: newChapterId,
      series_id: job.series_id,
      number: job.chapter_number || 1,
      title: job.chapter_title || `Capítulo ${job.chapter_number}`,
      order: job.chapter_number || 1,
      status: 'PUBLISHED',
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      page_count: job.extracted_pages.length,
      pages: job.extracted_pages,
      views_count: 0,
      comments_count: 0,
      description: `Publicado via pipeline de upload SÖGA a partir de ${job.original_filename}.`,
    };

    this.saveChapter(newChapter);

    // Mark job finished
    job.stage_message = `Publicado com sucesso como Capítulo ${job.chapter_number}.`;
    localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs));
    this.notify();

    return newChapter;
  }

  // --- USERS & RBAC ---
  public getUsers(): UserProfile[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USERS);
      let users: UserProfile[] = raw ? JSON.parse(raw) : [];
      if (!users || users.length === 0) {
        users = INITIAL_USERS;
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      } else {
        // Guarantee enrichment of user properties
        let changed = false;
        users = users.map((u) => {
          const initial = INITIAL_USERS.find((init) => init.id === u.id);
          const username = u.username || initial?.username || `@${u.name.toLowerCase().replace(/\s+/g, '')}`;
          const joined_at = u.joined_at || initial?.joined_at || u.created_at || '2023-01-10T10:00:00Z';
          const bio = u.bio !== undefined ? u.bio : (initial?.bio || 'Leitor no SÖGA');
          const banner_url = u.banner_url || initial?.banner_url || 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1600&q=80';
          const banner_type = u.banner_type || 'DEFAULT';
          const is_private = u.is_private !== undefined ? u.is_private : (initial?.is_private ?? false);
          const visibility_settings = u.visibility_settings || initial?.visibility_settings || {
            activity: 'PUBLIC',
            library: 'PUBLIC',
            stats: 'PUBLIC',
            history: 'PUBLIC',
            reviews: 'PUBLIC',
            followers: 'PUBLIC',
          };

          if (!u.username || !u.joined_at || !u.visibility_settings) {
            changed = true;
          }

          return {
            ...u,
            username,
            joined_at,
            bio,
            banner_url,
            banner_type,
            is_private,
            visibility_settings,
          };
        });

        if (changed) {
          localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
        }
      }
      return users;
    } catch {
      return INITIAL_USERS;
    }
  }

  public getUserById(userId: string): UserProfile | undefined {
    return this.getUsers().find((u) => u.id === userId);
  }

  public getUserByUsername(username: string): UserProfile | undefined {
    const clean = username.replace(/^@/, '').toLowerCase();
    return this.getUsers().find((u) => u.username.replace(/^@/, '').toLowerCase() === clean);
  }

  public updateUserProfile(userId: string, partial: Partial<UserProfile>): UserProfile {
    const users = this.getUsers();
    const index = users.findIndex((u) => u.id === userId);
    if (index === -1) {
      throw new Error(`User with ID ${userId} not found`);
    }

    const updated: UserProfile = {
      ...users[index],
      ...partial,
      id: users[index].id, // Prevent ID mutation
    };

    users[index] = updated;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    this.notify();
    return updated;
  }

  public setUserRole(userId: string, role: UserRole) {
    const users = this.getUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    const oldRole = user.role;
    user.role = role;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    this.logAudit({
      action: 'USER_ROLE_CHANGED',
      entity_type: 'USER',
      entity_id: userId,
      entity_name: user.name,
      before_data: { role: oldRole },
      after_data: { role },
    });

    this.notify();
  }

  public setUserStatus(userId: string, status: UserStatus, reason?: string) {
    const users = this.getUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    const oldStatus = user.status;
    user.status = status;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    this.logAudit({
      action: `USER_${status}`,
      entity_type: 'USER',
      entity_id: userId,
      entity_name: user.name,
      before_data: { status: oldStatus },
      after_data: { status, reason },
    });

    this.notify();
  }

  // --- READING PROGRESS ---
  public getReadingProgress(seriesId?: string, userId?: string): ReadingProgress[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    const list: ReadingProgress[] = raw ? JSON.parse(raw) : [];
    const targetUserId = userId || this.getCurrentUser().id;
    const userList = list.filter((p) => p.user_id === targetUserId);
    return seriesId ? userList.filter((p) => p.series_id === seriesId) : userList;
  }

  public getProgress(userId?: string): ReadingProgress[] {
    return this.getReadingProgress(undefined, userId);
  }

  public getRecentReadingSessions(limit = 6, userId?: string): { progress: ReadingProgress; series: Series; chapter: Chapter }[] {
    const userProgress = this.getReadingProgress(undefined, userId);
    const allSeries = this.getSeries();
    const allChapters = this.getChapters();

    // Sort by last_read_at desc
    const sorted = [...userProgress].sort(
      (a, b) => new Date(b.last_read_at).getTime() - new Date(a.last_read_at).getTime()
    );

    const results: { progress: ReadingProgress; series: Series; chapter: Chapter }[] = [];
    for (const prog of sorted) {
      const series = allSeries.find((s) => s.id === prog.series_id);
      const chapter = allChapters.find((c) => c.id === prog.chapter_id);
      if (series && chapter) {
        results.push({ progress: prog, series, chapter });
      }
      if (results.length >= limit) break;
    }
    return results;
  }

  public getLatestReadingItem(userId?: string): { progress: ReadingProgress; series: Series; chapter: Chapter } | null {
    const list = this.getRecentReadingSessions(1, userId);
    return list.length > 0 ? list[0] : null;
  }

  public saveReadingProgress(params: {
    series_id: string;
    chapter_id: string;
    page: number;
    scroll_position?: number;
    totalPages: number;
  }) {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    const all: ReadingProgress[] = raw ? JSON.parse(raw) : [];

    const idx = all.findIndex((p) => p.user_id === currentUserId && p.chapter_id === params.chapter_id);
    const percentage = Math.min(100, Math.round((params.page / params.totalPages) * 100));
    const isCompleted = percentage >= 100;

    const progress: ReadingProgress = {
      id: idx >= 0 ? all[idx].id : `prog-${Date.now()}`,
      user_id: currentUserId,
      series_id: params.series_id,
      chapter_id: params.chapter_id,
      page: params.page,
      scroll_position: params.scroll_position || 0,
      percentage,
      completed: isCompleted,
      started_at: idx >= 0 ? all[idx].started_at : new Date().toISOString(),
      last_read_at: new Date().toISOString(),
      completed_at: isCompleted ? new Date().toISOString() : undefined,
      device: 'Web Desktop',
    };

    if (idx >= 0) {
      all[idx] = progress;
    } else {
      all.unshift(progress);
    }
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(all));
    this.notify();
  }

  // --- LIBRARY ---
  public getLibrary(userId?: string): LibraryItem[] {
    const raw = localStorage.getItem(STORAGE_KEYS.LIBRARY);
    const list: LibraryItem[] = raw ? JSON.parse(raw) : [];
    const targetUserId = userId || this.getCurrentUser().id;
    return list.filter((i) => i.user_id === targetUserId);
  }

  public setLibraryItem(seriesId: string, status: LibraryItem['status'], isFavorite?: boolean) {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.LIBRARY);
    const all: LibraryItem[] = raw ? JSON.parse(raw) : [];

    const idx = all.findIndex((i) => i.user_id === currentUserId && i.series_id === seriesId);
    if (idx >= 0) {
      all[idx].status = status;
      if (isFavorite !== undefined) all[idx].is_favorite = isFavorite;
      all[idx].updated_at = new Date().toISOString();
    } else {
      all.unshift({
        id: `lib-${Date.now()}`,
        user_id: currentUserId,
        series_id: seriesId,
        status,
        is_favorite: !!isFavorite,
        added_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(all));
    this.notify();
  }

  public removeFromLibrary(seriesId: string) {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.LIBRARY);
    const all: LibraryItem[] = raw ? JSON.parse(raw) : [];
    const filtered = all.filter((i) => !(i.user_id === currentUserId && i.series_id === seriesId));
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(filtered));
    this.notify();
  }

  public toggleLibrary(seriesId: string, status: LibraryItem['status'] = 'READING') {
    const existing = this.getLibrary().find((i) => i.series_id === seriesId);
    if (existing) {
      this.removeFromLibrary(seriesId);
    } else {
      this.setLibraryItem(seriesId, status);
    }
  }

  // --- BOOKMARKS ---
  public getBookmarks(seriesId?: string): Bookmark[] {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    const list: Bookmark[] = raw ? JSON.parse(raw) : [];
    const currentUserId = this.getCurrentUser().id;
    const userBookmarks = list.filter((b) => b.user_id === currentUserId);
    return seriesId ? userBookmarks.filter((b) => b.series_id === seriesId) : userBookmarks;
  }

  public getBookmarksByChapter(chapterId: string): Bookmark[] {
    const userBookmarks = this.getBookmarks();
    return userBookmarks.filter((b) => b.chapter_id === chapterId);
  }

  public isPageBookmarked(chapterId: string, pageNumber: number): Bookmark | undefined {
    const chapterBookmarks = this.getBookmarksByChapter(chapterId);
    return chapterBookmarks.find((b) => b.page_number === pageNumber);
  }

  public addBookmark(params: {
    series_id: string;
    chapter_id: string;
    chapter_number: number;
    page_number: number;
    note?: string;
    page_image_url?: string;
    series_title?: string;
    chapter_title?: string;
  }) {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    const all: Bookmark[] = raw ? JSON.parse(raw) : [];

    // Check if bookmark for this exact page already exists; if so, update note
    const existingIndex = all.findIndex(
      (b) => b.user_id === currentUserId && b.chapter_id === params.chapter_id && b.page_number === params.page_number
    );

    if (existingIndex >= 0) {
      all[existingIndex] = {
        ...all[existingIndex],
        note: params.note,
        page_image_url: params.page_image_url || all[existingIndex].page_image_url,
        series_title: params.series_title || all[existingIndex].series_title,
        chapter_title: params.chapter_title || all[existingIndex].chapter_title,
        created_at: new Date().toISOString(),
      };
    } else {
      const bookmark: Bookmark = {
        id: `bm-${Date.now()}`,
        user_id: currentUserId,
        series_id: params.series_id,
        chapter_id: params.chapter_id,
        chapter_number: params.chapter_number,
        page_number: params.page_number,
        note: params.note,
        created_at: new Date().toISOString(),
        page_image_url: params.page_image_url,
        series_title: params.series_title,
        chapter_title: params.chapter_title,
      };
      all.unshift(bookmark);
    }

    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(all));
    this.notify();
  }

  public removeBookmark(id: string) {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    const all: Bookmark[] = raw ? JSON.parse(raw) : [];
    const filtered = all.filter((b) => b.id !== id);
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(filtered));
    this.notify();
  }

  public removeBookmarkByPage(chapterId: string, pageNumber: number) {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    const all: Bookmark[] = raw ? JSON.parse(raw) : [];
    const filtered = all.filter(
      (b) => !(b.user_id === currentUserId && b.chapter_id === chapterId && b.page_number === pageNumber)
    );
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(filtered));
    this.notify();
  }

  // --- RATINGS ---
  public getRatings(seriesId?: string, userId?: string): SeriesRating[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RATINGS);
      const list: SeriesRating[] = raw ? JSON.parse(raw) : [];
      return list.filter((r) => {
        if (seriesId && r.series_id !== seriesId) return false;
        if (userId && r.user_id !== userId) return false;
        return true;
      });
    } catch {
      return [];
    }
  }

  public getUserRating(seriesId: string, userId?: string): number | null {
    const targetUserId = userId || this.getCurrentUser().id;
    const list = this.getRatings(seriesId, targetUserId);
    return list.length > 0 ? list[0].rating : null;
  }

  public rateSeries(seriesId: string, rating: number, userId?: string): { rating_avg: number; rating_count: number } {
    const targetUserId = userId || this.getCurrentUser().id;
    const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
    const allRatings = this.getRatings();
    const existingIndex = allRatings.findIndex((r) => r.series_id === seriesId && r.user_id === targetUserId);
    const now = new Date().toISOString();

    const previousRating = existingIndex >= 0 ? allRatings[existingIndex].rating : null;

    if (existingIndex >= 0) {
      allRatings[existingIndex] = {
        ...allRatings[existingIndex],
        rating: clampedRating,
        updated_at: now,
      };
    } else {
      allRatings.push({
        id: `rat-${Date.now()}`,
        series_id: seriesId,
        user_id: targetUserId,
        rating: clampedRating,
        created_at: now,
        updated_at: now,
      });
    }
    localStorage.setItem(STORAGE_KEYS.RATINGS, JSON.stringify(allRatings));

    // Update Series aggregated average and count
    const allSeries = this.getSeries();
    const series = allSeries.find((s) => s.id === seriesId);
    if (series) {
      const currentCount = series.rating_count || 1;
      const currentAvg = series.rating_avg || 4.5;
      
      let newCount = currentCount;
      let newAvg = currentAvg;

      if (previousRating !== null) {
        // User updated their existing vote
        const totalSum = (currentAvg * currentCount) - previousRating + clampedRating;
        newAvg = totalSum / currentCount;
      } else {
        // User cast a new vote
        newCount = currentCount + 1;
        const totalSum = (currentAvg * currentCount) + clampedRating;
        newAvg = totalSum / newCount;
      }

      series.rating_avg = Math.round(newAvg * 10) / 10;
      series.rating_count = newCount;
      series.updated_at = now;
      localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify(allSeries));

      this.notify();
      return { rating_avg: series.rating_avg, rating_count: series.rating_count };
    }

    this.notify();
    return { rating_avg: clampedRating, rating_count: 1 };
  }

  // --- DATA EXPORT & PORTABILITY ---
  public exportUserData(userId?: string): UserDataExport {
    const targetUser = userId ? this.getUserById(userId) || this.getCurrentUser() : this.getCurrentUser();
    const targetId = targetUser.id;

    const readingProgress = this.getReadingProgress(undefined, targetId);
    const library = this.getLibrary(targetId);
    const bookmarks = this.getBookmarks();
    const ratings = this.getRatings(undefined, targetId);
    const badges = this.getUserBadges(targetId);
    const collections = this.getCollections(targetId);

    return {
      export_version: '2.4.0',
      exported_at: new Date().toISOString(),
      app: 'SÖGA Manga & Webtoon Reader',
      user: targetUser,
      reading_progress: readingProgress,
      library: library,
      bookmarks: bookmarks,
      ratings: ratings,
      badges: badges,
      collections: collections,
      summary: {
        total_progress_records: readingProgress.length,
        total_library_items: library.length,
        total_bookmarks: bookmarks.length,
        total_ratings: ratings.length,
        total_badges: badges.length,
      },
    };
  }

  // --- COMMENTS ---
  public getComments(seriesId?: string, chapterId?: string): Comment[] {
    const raw = localStorage.getItem(STORAGE_KEYS.COMMENTS);
    const list: Comment[] = raw ? JSON.parse(raw) : [];
    if (!seriesId) return list;
    return list.filter((c) => {
      if (c.series_id !== seriesId) return false;
      if (chapterId && c.chapter_id !== chapterId) return false;
      return true;
    });
  }

  public addComment(params: { series_id: string; chapter_id?: string; text: string; is_spoiler: boolean }) {
    const user = this.getCurrentUser();
    const raw = localStorage.getItem(STORAGE_KEYS.COMMENTS);
    const all: Comment[] = raw ? JSON.parse(raw) : [];

    const comment: Comment = {
      id: `comm-${Date.now()}`,
      user_id: user.id,
      user_name: user.name,
      user_avatar: user.avatar_url,
      user_role: user.role,
      series_id: params.series_id,
      chapter_id: params.chapter_id,
      text: params.text,
      is_spoiler: params.is_spoiler,
      is_official: user.role === 'SUPER_ADMIN' || user.role === 'EDITOR',
      likes_count: 0,
      moderation_status: 'APPROVED',
      created_at: new Date().toISOString(),
    };

    all.unshift(comment);
    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(all));
    this.notify();
  }

  public likeComment(commentId: string): Comment | null {
    const raw = localStorage.getItem(STORAGE_KEYS.COMMENTS);
    const all: Comment[] = raw ? JSON.parse(raw) : [];
    const c = all.find((item) => item.id === commentId);
    if (!c) return null;

    if (c.user_has_liked) {
      c.user_has_liked = false;
      c.likes_count = Math.max(0, (c.likes_count || 1) - 1);
    } else {
      c.user_has_liked = true;
      c.likes_count = (c.likes_count || 0) + 1;
    }

    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(all));
    this.notify();
    return c;
  }

  public setCommentModeration(commentId: string, status: Comment['moderation_status']) {
    const raw = localStorage.getItem(STORAGE_KEYS.COMMENTS);
    const all: Comment[] = raw ? JSON.parse(raw) : [];
    const c = all.find((item) => item.id === commentId);
    if (!c) return;
    const old = c.moderation_status;
    c.moderation_status = status;
    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(all));

    this.logAudit({
      action: `COMMENT_${status}`,
      entity_type: 'COMMENT',
      entity_id: commentId,
      entity_name: `Comentário de ${c.user_name}`,
      before_data: { moderation_status: old },
      after_data: { moderation_status: status },
    });

    this.notify();
  }

  // --- SUGGESTIONS & VOTES ---
  public getSuggestions(): Suggestion[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SUGGESTIONS);
    return raw ? JSON.parse(raw) : [];
  }

  public addSuggestion(params: { type: Suggestion['type']; title: string; description: string }) {
    const user = this.getCurrentUser();
    const all = this.getSuggestions();

    const sug: Suggestion = {
      id: `sug-${Date.now()}`,
      user_id: user.id,
      user_name: user.name,
      user_avatar: user.avatar_url,
      type: params.type,
      title: params.title,
      description: params.description,
      status: 'RECEIVED',
      votes_count: 1,
      user_has_voted: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    all.unshift(sug);
    localStorage.setItem(STORAGE_KEYS.SUGGESTIONS, JSON.stringify(all));
    this.notify();
  }

  public toggleSuggestionVote(id: string) {
    const all = this.getSuggestions();
    const sug = all.find((s) => s.id === id);
    if (!sug) return;
    if (sug.user_has_voted) {
      sug.votes_count = Math.max(0, sug.votes_count - 1);
      sug.user_has_voted = false;
    } else {
      sug.votes_count += 1;
      sug.user_has_voted = true;
    }
    localStorage.setItem(STORAGE_KEYS.SUGGESTIONS, JSON.stringify(all));
    this.notify();
  }

  public updateSuggestionStatus(id: string, status?: SuggestionStatus, response?: string, isPinned?: boolean) {
    const all = this.getSuggestions();
    const sug = all.find((s) => s.id === id);
    if (!sug) return;
    const oldStatus = sug.status;
    if (status !== undefined) sug.status = status;
    if (response !== undefined) sug.admin_response = response;
    if (isPinned !== undefined) sug.is_pinned = isPinned;
    sug.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.SUGGESTIONS, JSON.stringify(all));

    this.logAudit({
      action: status ? `SUGGESTION_${status}` : 'SUGGESTION_UPDATED',
      entity_type: 'SUGGESTION',
      entity_id: id,
      entity_name: sug.title,
      before_data: { status: oldStatus },
      after_data: { status: sug.status, admin_response: response, is_pinned: sug.is_pinned },
    });

    this.notify();
  }

  // --- MODERATION REPORTS ---
  public getReports(): ModerationReport[] {
    const raw = localStorage.getItem(STORAGE_KEYS.REPORTS);
    return raw ? JSON.parse(raw) : [];
  }

  public resolveReport(id: string, action: 'RESOLVED' | 'DISMISSED', notes?: string) {
    const reports = this.getReports();
    const rep = reports.find((r) => r.id === id);
    if (!rep) return;
    rep.status = action;
    rep.resolution_notes = notes;
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));

    this.logAudit({
      action: `REPORT_${action}`,
      entity_type: 'COMMENT',
      entity_id: rep.target_id,
      entity_name: `Denúncia #${rep.id}`,
      before_data: { status: 'PENDING' },
      after_data: { status: action, notes },
    });

    this.notify();
  }

  // --- AUDIT LOGS ---
  public getAuditLogs(): AuditLog[] {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT);
    return raw ? JSON.parse(raw) : [];
  }

  public logAudit(entry: Omit<AuditLog, 'id' | 'created_at' | 'admin_user_id' | 'admin_name' | 'ip_hash'>) {
    const user = this.getCurrentUser();
    const all = this.getAuditLogs();
    const newLog: AuditLog = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      admin_user_id: user.id,
      admin_name: `${user.name} (${user.role})`,
      created_at: new Date().toISOString(),
      ip_hash: '200.189.xx.xx [SSL/TLS]',
      ...entry,
    };
    all.unshift(newLog);
    localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(all.slice(0, 100)));
  }

  // --- FEATURE FLAGS ---
  public getFeatureFlags(): FeatureFlags {
    const raw = localStorage.getItem(STORAGE_KEYS.FLAGS);
    return raw ? JSON.parse(raw) : INITIAL_FEATURE_FLAGS;
  }

  public setFeatureFlag(key: keyof FeatureFlags, val: boolean) {
    const flags = this.getFeatureFlags();
    const old = flags[key];
    flags[key] = val;
    localStorage.setItem(STORAGE_KEYS.FLAGS, JSON.stringify(flags));

    this.logAudit({
      action: 'FEATURE_FLAG_CHANGED',
      entity_type: 'SETTINGS',
      entity_id: key,
      entity_name: `Feature Flag: ${key}`,
      before_data: { [key]: old },
      after_data: { [key]: val },
    });

    this.notify();
  }

  // ==========================================
  // --- OFFLINE READING & STORAGE MANAGER ---
  // ==========================================
  public getOfflineChapters(): OfflineChapter[] {
    const raw = localStorage.getItem(STORAGE_KEYS.OFFLINE_CHAPTERS);
    return raw ? JSON.parse(raw) : [];
  }

  public getOfflineChapterById(chapterId: string): OfflineChapter | undefined {
    return this.getOfflineChapters().find((c) => c.id === chapterId);
  }

  public getOfflineSeries(): OfflineSeries[] {
    const chapters = this.getOfflineChapters();
    const seriesMap = new Map<string, OfflineSeries>();

    chapters.forEach((chap) => {
      if (!seriesMap.has(chap.series_id)) {
        seriesMap.set(chap.series_id, {
          series_id: chap.series_id,
          series_title: chap.series_title,
          cover_url: chap.series_cover,
          type: chap.series_type,
          author: this.getSeriesById(chap.series_id)?.author || 'Autor SÖGA',
          chapters: [],
          total_size_bytes: 0,
          formatted_size: '0 MB',
          last_downloaded_at: chap.downloaded_at,
        });
      }

      const s = seriesMap.get(chap.series_id)!;
      s.chapters.push(chap);
      s.total_size_bytes += chap.size_in_bytes;
      s.formatted_size = `${(s.total_size_bytes / (1024 * 1024)).toFixed(1)} MB`;
      if (new Date(chap.downloaded_at) > new Date(s.last_downloaded_at)) {
        s.last_downloaded_at = chap.downloaded_at;
      }
    });

    return Array.from(seriesMap.values());
  }

  public isChapterDownloaded(chapterId: string): boolean {
    return this.getOfflineChapters().some((c) => c.id === chapterId);
  }

  public isSeriesDownloaded(seriesId: string): boolean {
    const allChapters = this.getChapters(seriesId);
    if (allChapters.length === 0) return false;
    const offlineChaps = this.getOfflineChapters().filter((c) => c.series_id === seriesId);
    return offlineChaps.length >= allChapters.length;
  }

  public async downloadChapter(
    seriesOrId: string | Series,
    chapterOrId: string | Chapter,
    onProgress?: (pct: number) => void
  ): Promise<OfflineChapter> {
    const seriesId = typeof seriesOrId === 'string' ? seriesOrId : seriesOrId.id;
    const chapterId = typeof chapterOrId === 'string' ? chapterOrId : chapterOrId.id;
    const series = typeof seriesOrId === 'object' ? seriesOrId : (this.getSeriesById(seriesId) || this.getSeries()[0]);
    const chapter = typeof chapterOrId === 'object' ? chapterOrId : (this.getChapterById(chapterId) || this.getChapters(seriesId)[0]);

    // Simulação progressiva e natural de download de páginas e compressão WebP
    if (onProgress) {
      onProgress(15);
      await new Promise((r) => setTimeout(r, 120));
      onProgress(45);
      await new Promise((r) => setTimeout(r, 180));
      onProgress(85);
      await new Promise((r) => setTimeout(r, 150));
      onProgress(100);
    }

    const pages = chapter?.pages && chapter.pages.length > 0
      ? chapter.pages
      : createPages(series?.title || 'Obra', chapterId, chapter?.page_count || 14, series?.type === 'MANHWA' ? 'manhwa' : 'manga');

    const approxSize = pages.length * 1.85 * 1024 * 1024; // ~1.85 MB por página normalizada

    const offlineItem: OfflineChapter = {
      id: chapterId,
      series_id: seriesId,
      series_title: series?.title || 'Obra Desconhecida',
      series_cover: series?.cover_url || '',
      series_type: series?.type || 'MANGA',
      chapter_number: chapter?.number || 1,
      chapter_title: chapter?.title || `Capítulo ${chapter?.number || 1}`,
      page_count: pages.length,
      pages,
      downloaded_at: new Date().toISOString(),
      size_in_bytes: Math.round(approxSize),
      formatted_size: `${(approxSize / (1024 * 1024)).toFixed(1)} MB`,
    };

    const all = this.getOfflineChapters();
    const idx = all.findIndex((c) => c.id === chapterId);
    if (idx >= 0) {
      all[idx] = offlineItem;
    } else {
      all.unshift(offlineItem);
    }

    localStorage.setItem(STORAGE_KEYS.OFFLINE_CHAPTERS, JSON.stringify(all));
    this.notify();
    return offlineItem;
  }

  public async downloadEntireSeries(
    seriesId: string,
    onProgress?: (downloaded: number, total: number) => void
  ): Promise<void> {
    const chapters = this.getChapters(seriesId);
    for (let i = 0; i < chapters.length; i++) {
      await this.downloadChapter(seriesId, chapters[i].id);
      if (onProgress) {
        onProgress(i + 1, chapters.length);
      }
    }
  }

  public deleteDownloadedChapter(chapterId: string) {
    const all = this.getOfflineChapters();
    const filtered = all.filter((c) => c.id !== chapterId);
    localStorage.setItem(STORAGE_KEYS.OFFLINE_CHAPTERS, JSON.stringify(filtered));
    this.notify();
  }

  public deleteDownloadedSeries(seriesId: string) {
    const all = this.getOfflineChapters();
    const filtered = all.filter((c) => c.series_id !== seriesId);
    localStorage.setItem(STORAGE_KEYS.OFFLINE_CHAPTERS, JSON.stringify(filtered));
    this.notify();
  }

  public clearAllOfflineStorage() {
    localStorage.setItem(STORAGE_KEYS.OFFLINE_CHAPTERS, JSON.stringify([]));
    this.notify();
  }

  public getOfflineStorageStats(): OfflineStorageStats {
    const chapters = this.getOfflineChapters();
    const usedBytes = chapters.reduce((acc, c) => acc + (c.size_in_bytes || 0), 0);
    const quotaBytes = 2048 * 1024 * 1024; // 2.0 GB alocados para o PWA/APK SÖGA
    const percentage = Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10);
    const seriesSet = new Set(chapters.map((c) => c.series_id));
    const formattedUsed = `${(usedBytes / (1024 * 1024)).toFixed(1)} MB`;

    return {
      usedBytes,
      quotaBytes,
      percentage,
      formattedUsed,
      usedFormatted: formattedUsed,
      formattedQuota: '2.0 GB',
      totalChapters: chapters.length,
      totalSeries: seriesSet.size,
      isSimulatedOffline: this.isOfflineMode(),
    };
  }

  public isOfflineMode(): boolean {
    return localStorage.getItem(STORAGE_KEYS.SIMULATED_OFFLINE) === 'true';
  }

  public setOfflineMode(enabled: boolean) {
    localStorage.setItem(STORAGE_KEYS.SIMULATED_OFFLINE, enabled ? 'true' : 'false');
    this.notify();
  }

  // ==========================================
  // --- PUSH NOTIFICATIONS SYSTEM ---
  // ==========================================
  public getNotifications(): AppNotification[] {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const list: AppNotification[] = raw ? JSON.parse(raw) : [];
    const currentUserId = this.getCurrentUser().id;
    return list
      .filter((n) => n.user_id === currentUserId || n.user_id === 'all')
      .map((n) => ({ ...n, is_read: n.read }));
  }

  public getUnreadNotificationsCount(): number {
    return this.getNotifications().filter((n) => !n.read).length;
  }

  public getUnreadNotificationCount(): number {
    return this.getUnreadNotificationsCount();
  }

  public getChaptersBySeries(seriesId: string): Chapter[] {
    return this.getChapters(seriesId);
  }

  public markNotificationAsRead(id: string) {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const all: AppNotification[] = raw ? JSON.parse(raw) : [];
    const item = all.find((n) => n.id === id);
    if (item) {
      item.read = true;
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(all));
      this.notify();
    }
  }

  public markAllNotificationsAsRead() {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const all: AppNotification[] = raw ? JSON.parse(raw) : [];
    all.forEach((n) => {
      if (n.user_id === currentUserId || n.user_id === 'all') {
        n.read = true;
      }
    });
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(all));
    this.notify();
  }

  public deleteNotification(id: string) {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const all: AppNotification[] = raw ? JSON.parse(raw) : [];
    const filtered = all.filter((n) => n.id !== id);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(filtered));
    this.notify();
  }

  public clearAllNotifications() {
    const currentUserId = this.getCurrentUser().id;
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const all: AppNotification[] = raw ? JSON.parse(raw) : [];
    const filtered = all.filter((n) => n.user_id !== currentUserId && n.user_id !== 'all');
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(filtered));
    this.notify();
  }

  public getNotificationPreferences(): NotificationPreferences {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATION_PREFS);
    return raw ? JSON.parse(raw) : INITIAL_NOTIFICATION_PREFS;
  }

  public saveNotificationPreferences(prefs: Partial<NotificationPreferences>) {
    const current = this.getNotificationPreferences();
    const updated = { ...current, ...prefs };
    localStorage.setItem(STORAGE_KEYS.NOTIFICATION_PREFS, JSON.stringify(updated));
    this.notify();
  }

  public sendPushNotification(notif: Omit<AppNotification, 'id' | 'created_at' | 'read' | 'user_id'> & { user_id?: string }) {
    const prefs = this.getNotificationPreferences();

    // Respeitar preferências configuráveis do usuário
    if (notif.type === 'NEW_CHAPTER' && !prefs.new_chapters) return;
    if (notif.type === 'COMMENT_REPLY' && !prefs.comment_replies) return;
    if (notif.type === 'COMMENT_LIKE' && !prefs.comment_likes) return;
    if (notif.type === 'SUGGESTION_UPDATE' && !prefs.community_suggestions) return;
    if (notif.type === 'SYSTEM_ANNOUNCEMENT' && !prefs.editorial_announcements) return;

    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const all: AppNotification[] = raw ? JSON.parse(raw) : [];

    const newNotification: AppNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      user_id: notif.user_id || this.getCurrentUser().id,
      type: notif.type,
      title: notif.title,
      body: notif.body,
      target_url: notif.target_url,
      series_id: notif.series_id,
      chapter_id: notif.chapter_id,
      read: false,
      created_at: new Date().toISOString(),
      action_label: notif.action_label,
    };

    all.unshift(newNotification);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(all));

    // Se o navegador tiver permissão de Web Push ativo e a flag estiver habilitada
    if (prefs.enable_push && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(newNotification.title, {
          body: newNotification.body,
          icon: '/favicon.ico',
        });
      } catch {
        // Ignorar se contexto iframe bloquear notificação nativa
      }
    }

    this.notify();
  }

  public sendNotification(notif: Omit<AppNotification, 'id' | 'created_at' | 'read' | 'user_id'> & { user_id?: string }) {
    return this.sendPushNotification(notif);
  }

  // ========================================================
  // --- SÖGA READER PROFILE ("VIDA DO LEITOR") SERVICES ---
  // ========================================================

  // --- BADGES / MARCAS ---
  public getBadges(): Badge[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.BADGES);
      return raw ? JSON.parse(raw) : INITIAL_BADGES;
    } catch {
      return INITIAL_BADGES;
    }
  }

  public getUserBadges(userId?: string): UserBadge[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USER_BADGES);
      const all: UserBadge[] = raw ? JSON.parse(raw) : INITIAL_USER_BADGES;
      if (userId) {
        return all.filter((ub) => ub.user_id === userId);
      }
      return all;
    } catch {
      return INITIAL_USER_BADGES;
    }
  }

  public awardBadge(userId: string, badgeCode: string, metadata?: Record<string, any>): UserBadge | null {
    const badges = this.getBadges();
    const badge = badges.find((b) => b.code === badgeCode);
    if (!badge) return null;

    const userBadges = this.getUserBadges();
    const alreadyEarned = userBadges.some((ub) => ub.user_id === userId && ub.badge_id === badge.id);
    if (alreadyEarned) return null;

    const newAward: UserBadge = {
      id: `ub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      user_id: userId,
      badge_id: badge.id,
      earned_at: new Date().toISOString(),
      metadata,
    };

    userBadges.push(newAward);
    localStorage.setItem(STORAGE_KEYS.USER_BADGES, JSON.stringify(userBadges));

    // Log Activity in User's Story
    this.logProfileActivity(userId, 'BADGE_EARNED', 'badge', badge.id, {
      badge_name: badge.name,
      badge_icon: badge.icon,
      badge_code: badge.code,
      title: `Desbloqueou a marca: ${badge.name}`,
    });

    // Send push notification
    this.sendNotification({
      user_id: userId,
      type: 'SYSTEM_ANNOUNCEMENT',
      title: `Nova Marca Conquistada: ${badge.name}!`,
      body: badge.description,
      action_label: 'Ver no Perfil',
    });

    this.notify();
    return newAward;
  }

  public evaluateAndAwardBadges(userId: string): { newlyAwarded: Badge[] } {
    const user = this.getUserById(userId);
    if (!user) return { newlyAwarded: [] };

    const badges = this.getBadges();
    const existing = this.getUserBadges(userId);
    const existingBadgeIds = new Set(existing.map((e) => e.badge_id));
    const newlyAwarded: Badge[] = [];

    const library = this.getLibrary(userId);
    const progressList = this.getProgress(userId);
    const comments = this.getComments().filter((c) => c.user_id === userId);
    const collections = this.getCollections(userId);

    const chaptersRead = user.chapters_read_count || progressList.filter((p) => p.completed).length;
    const seriesCompleted = user.series_completed_count || library.filter((l) => l.status === 'COMPLETED').length;
    const favoritesCount = library.filter((l) => l.is_favorite).length;

    // Check genres read
    const allSeries = this.getSeries();
    const readSeriesIds = new Set(progressList.map((p) => p.series_id));
    const distinctGenres = new Set<string>();
    const distinctFormats = new Set<string>();
    readSeriesIds.forEach((sid) => {
      const s = allSeries.find((ser) => ser.id === sid);
      if (s) {
        s.genres.forEach((g) => distinctGenres.add(g));
        distinctFormats.add(s.type);
      }
    });

    // Check night reading from progress timestamps
    const hasNightReading = progressList.some((p) => {
      const d = new Date(p.last_read_at || p.started_at);
      const h = d.getHours();
      return h >= 0 && h < 5;
    });

    // Evaluation rules
    badges.forEach((b) => {
      if (existingBadgeIds.has(b.id)) return;

      let qualify = false;
      switch (b.code) {
        case 'PRIMEIRA_PAGINA':
          qualify = chaptersRead >= 1;
          break;
        case 'PRIMEIRA_HISTORIA':
          qualify = seriesCompleted >= 1;
          break;
        case 'PRIMEIRO_COMENTARIO':
          qualify = comments.length >= 1;
          break;
        case 'PRIMEIRO_FAVORITO':
          qualify = favoritesCount >= 1;
          break;
        case 'PRIMEIRA_LISTA':
          qualify = collections.length >= 1;
          break;
        case 'CENTENARIO':
          qualify = chaptersRead >= 100;
          break;
        case 'QUINHENTOS':
          qualify = chaptersRead >= 500;
          break;
        case 'MIL':
          qualify = chaptersRead >= 1000;
          break;
        case 'CINCO_MIL':
          qualify = chaptersRead >= 5000;
          break;
        case 'BIBLIOTECARIO':
          qualify = library.length >= 25;
          break;
        case 'COLECIONADOR':
          qualify = library.length >= 75;
          break;
        case 'VOZ_DA_COMUNIDADE':
          qualify = comments.length >= 25;
          break;
        case 'EXPLORADOR':
          qualify = distinctGenres.size >= 5;
          break;
        case 'MULTIVERSO':
          qualify = distinctFormats.size >= 3;
          break;
        case 'MADRUGADA':
          qualify = hasNightReading;
          break;
        case 'COMPLETISTA':
          qualify = seriesCompleted >= 5;
          break;
        case 'LEITOR_ANTIGO': {
          const joined = new Date(user.joined_at || user.created_at).getTime();
          const oneYearAgo = Date.now() - 365 * 24 * 60 * 60 * 1000;
          qualify = joined <= oneYearAgo;
          break;
        }
        case 'LEITOR_VETERANO': {
          const joined = new Date(user.joined_at || user.created_at).getTime();
          const threeYearsAgo = Date.now() - 3 * 365 * 24 * 60 * 60 * 1000;
          qualify = joined <= threeYearsAgo;
          break;
        }
        case 'DESDE_O_COMECO': {
          const joinedYear = new Date(user.joined_at || user.created_at).getFullYear();
          qualify = joinedYear <= 2023;
          break;
        }
      }

      if (qualify) {
        this.awardBadge(userId, b.code);
        newlyAwarded.push(b);
      }
    });

    return { newlyAwarded };
  }

  // --- COLLECTIONS (CUSTOM LISTS) ---
  public getCollections(userId?: string): Collection[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.COLLECTIONS);
      const all: Collection[] = raw ? JSON.parse(raw) : INITIAL_COLLECTIONS;
      if (userId) {
        return all.filter((c) => c.user_id === userId);
      }
      return all;
    } catch {
      return INITIAL_COLLECTIONS;
    }
  }

  public getCollectionById(collectionId: string): Collection | undefined {
    return this.getCollections().find((c) => c.id === collectionId);
  }

  public createCollection(
    userId: string,
    data: {
      name: string;
      description: string;
      cover_type: CollectionCoverType;
      cover_series_id?: string;
      cover_image_path?: string;
      visibility: VisibilityLevel;
      sort_mode: CollectionSortMode;
      initialSeriesIds?: string[];
    }
  ): Collection {
    const collections = this.getCollections();
    const newId = `col-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const items: CollectionItem[] = (data.initialSeriesIds || []).map((sid, idx) => ({
      id: `ci-${Date.now()}-${idx}`,
      collection_id: newId,
      series_id: sid,
      position: idx,
      added_at: new Date().toISOString(),
    }));

    const newCollection: Collection = {
      id: newId,
      user_id: userId,
      name: data.name,
      description: data.description,
      cover_type: data.cover_type,
      cover_series_id: data.cover_series_id,
      cover_image_path: data.cover_image_path,
      visibility: data.visibility,
      sort_mode: data.sort_mode,
      items,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    collections.unshift(newCollection);
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));

    this.logProfileActivity(userId, 'LIST_CREATED', 'collection', newId, {
      collection_name: data.name,
      cover_url: data.cover_image_path,
      title: `Criou a lista "${data.name}"`,
    }, data.visibility);

    // Evaluate FIRST_LIST badge
    this.awardBadge(userId, 'PRIMEIRA_LISTA');

    this.notify();
    return newCollection;
  }

  public updateCollection(collectionId: string, data: Partial<Collection>): Collection | null {
    const collections = this.getCollections();
    const index = collections.findIndex((c) => c.id === collectionId);
    if (index === -1) return null;

    const updated: Collection = {
      ...collections[index],
      ...data,
      id: collectionId,
      user_id: collections[index].user_id,
      updated_at: new Date().toISOString(),
    };

    collections[index] = updated;
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));
    this.notify();
    return updated;
  }

  public deleteCollection(collectionId: string): boolean {
    const collections = this.getCollections();
    const filtered = collections.filter((c) => c.id !== collectionId);
    if (filtered.length === collections.length) return false;

    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(filtered));
    this.notify();
    return true;
  }

  public addSeriesToCollection(collectionId: string, seriesId: string): boolean {
    const collections = this.getCollections();
    const col = collections.find((c) => c.id === collectionId);
    if (!col) return false;

    if (col.items.some((item) => item.series_id === seriesId)) {
      return false; // already in list
    }

    col.items.push({
      id: `ci-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      collection_id: collectionId,
      series_id: seriesId,
      position: col.items.length,
      added_at: new Date().toISOString(),
    });

    col.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));
    this.notify();
    return true;
  }

  public removeSeriesFromCollection(collectionId: string, seriesId: string): boolean {
    const collections = this.getCollections();
    const col = collections.find((c) => c.id === collectionId);
    if (!col) return false;

    col.items = col.items.filter((item) => item.series_id !== seriesId);
    col.items.forEach((item, idx) => {
      item.position = idx;
    });

    col.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));
    this.notify();
    return true;
  }

  public reorderCollectionItems(collectionId: string, orderedSeriesIds: string[]): boolean {
    const collections = this.getCollections();
    const col = collections.find((c) => c.id === collectionId);
    if (!col) return false;

    const newItems: CollectionItem[] = [];
    orderedSeriesIds.forEach((sid, idx) => {
      const existing = col.items.find((item) => item.series_id === sid);
      if (existing) {
        newItems.push({ ...existing, position: idx });
      }
    });

    col.items = newItems;
    col.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));
    this.notify();
    return true;
  }

  // --- FOLLOWERS & FOLLOWING ---
  public getFollowRelationships(): FollowRelationship[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FOLLOWERS);
      return raw ? JSON.parse(raw) : INITIAL_FOLLOWERS;
    } catch {
      return INITIAL_FOLLOWERS;
    }
  }

  public getFollowRequests(): FollowRequest[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FOLLOW_REQUESTS);
      return raw ? JSON.parse(raw) : INITIAL_FOLLOW_REQUESTS;
    } catch {
      return INITIAL_FOLLOW_REQUESTS;
    }
  }

  public getFollowers(userId: string): UserProfile[] {
    const rels = this.getFollowRelationships().filter((r) => r.target_user_id === userId);
    const users = this.getUsers();
    return rels.map((r) => users.find((u) => u.id === r.follower_id)).filter(Boolean) as UserProfile[];
  }

  public getFollowing(userId: string): UserProfile[] {
    const rels = this.getFollowRelationships().filter((r) => r.follower_id === userId);
    const users = this.getUsers();
    return rels.map((r) => users.find((u) => u.id === r.target_user_id)).filter(Boolean) as UserProfile[];
  }

  public isFollowing(followerId: string, targetUserId: string): boolean {
    return this.getFollowRelationships().some(
      (r) => r.follower_id === followerId && r.target_user_id === targetUserId
    );
  }

  public isFollowedBy(userId: string, potentialFollowerId: string): boolean {
    return this.getFollowRelationships().some(
      (r) => r.follower_id === potentialFollowerId && r.target_user_id === userId
    );
  }

  public getFollowRequestStatus(requesterId: string, targetUserId: string): FollowRequestStatus | null {
    const req = this.getFollowRequests().find(
      (r) => r.requester_id === requesterId && r.target_user_id === targetUserId && r.status === 'PENDING'
    );
    return req ? req.status : null;
  }

  public followUser(followerId: string, targetUserId: string): { success: boolean; requested?: boolean } {
    if (followerId === targetUserId) return { success: false };

    const targetUser = this.getUserById(targetUserId);
    if (!targetUser) return { success: false };

    const rels = this.getFollowRelationships();
    if (rels.some((r) => r.follower_id === followerId && r.target_user_id === targetUserId)) {
      return { success: true }; // already following
    }

    // If target user is private, create pending Follow Request
    if (targetUser.is_private) {
      const requests = this.getFollowRequests();
      const existingReq = requests.find(
        (r) => r.requester_id === followerId && r.target_user_id === targetUserId && r.status === 'PENDING'
      );
      if (existingReq) {
        return { success: true, requested: true };
      }

      const newReq: FollowRequest = {
        id: `freq-${Date.now()}`,
        requester_id: followerId,
        target_user_id: targetUserId,
        status: 'PENDING',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      requests.push(newReq);
      localStorage.setItem(STORAGE_KEYS.FOLLOW_REQUESTS, JSON.stringify(requests));

      const followerUser = this.getUserById(followerId);
      this.sendNotification({
        user_id: targetUserId,
        type: 'SYSTEM_ANNOUNCEMENT',
        title: 'Nova Solicitação para Seguir',
        body: `${followerUser?.name || 'Um leitor'} solicitou permissão para seguir seu perfil fechado.`,
        action_label: 'Analisar Pedido',
      });

      this.notify();
      return { success: true, requested: true };
    }

    // Direct follow for public profiles
    rels.push({
      id: `fol-${Date.now()}`,
      follower_id: followerId,
      target_user_id: targetUserId,
      created_at: new Date().toISOString(),
    });
    localStorage.setItem(STORAGE_KEYS.FOLLOWERS, JSON.stringify(rels));

    const followerUser = this.getUserById(followerId);
    this.sendNotification({
      user_id: targetUserId,
      type: 'SYSTEM_ANNOUNCEMENT',
      title: 'Novo Seguidor!',
      body: `${followerUser?.name || 'Um leitor'} começou a seguir sua jornada no SÖGA.`,
      action_label: 'Ver Perfil',
    });

    this.notify();
    return { success: true, requested: false };
  }

  public unfollowUser(followerId: string, targetUserId: string): boolean {
    const rels = this.getFollowRelationships();
    const filtered = rels.filter((r) => !(r.follower_id === followerId && r.target_user_id === targetUserId));
    if (filtered.length === rels.length) return false;

    localStorage.setItem(STORAGE_KEYS.FOLLOWERS, JSON.stringify(filtered));

    // Also cancel any pending requests
    const requests = this.getFollowRequests();
    const filteredReqs = requests.filter((r) => !(r.requester_id === followerId && r.target_user_id === targetUserId));
    localStorage.setItem(STORAGE_KEYS.FOLLOW_REQUESTS, JSON.stringify(filteredReqs));

    this.notify();
    return true;
  }

  public removeFollower(userId: string, followerId: string): boolean {
    const rels = this.getFollowRelationships();
    const filtered = rels.filter((r) => !(r.follower_id === followerId && r.target_user_id === userId));
    if (filtered.length === rels.length) return false;

    localStorage.setItem(STORAGE_KEYS.FOLLOWERS, JSON.stringify(filtered));
    this.notify();
    return true;
  }

  public getPendingFollowRequests(targetUserId: string): FollowRequest[] {
    return this.getFollowRequests().filter((r) => r.target_user_id === targetUserId && r.status === 'PENDING');
  }

  public respondToFollowRequest(requestId: string, accept: boolean): boolean {
    const requests = this.getFollowRequests();
    const req = requests.find((r) => r.id === requestId);
    if (!req || req.status !== 'PENDING') return false;

    req.status = accept ? 'ACCEPTED' : 'REJECTED';
    req.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.FOLLOW_REQUESTS, JSON.stringify(requests));

    if (accept) {
      const rels = this.getFollowRelationships();
      if (!rels.some((r) => r.follower_id === req.requester_id && r.target_user_id === req.target_user_id)) {
        rels.push({
          id: `fol-${Date.now()}`,
          follower_id: req.requester_id,
          target_user_id: req.target_user_id,
          created_at: new Date().toISOString(),
        });
        localStorage.setItem(STORAGE_KEYS.FOLLOWERS, JSON.stringify(rels));
      }

      const targetUser = this.getUserById(req.target_user_id);
      this.sendNotification({
        user_id: req.requester_id,
        type: 'SYSTEM_ANNOUNCEMENT',
        title: 'Pedido de Acesso Aceito',
        body: `${targetUser?.name || 'O leitor'} aceitou seu pedido para seguir o perfil.`,
        action_label: 'Visitar Perfil',
      });
    }

    this.notify();
    return true;
  }

  // --- PROFILE ACTIVITIES ("SUA HISTÓRIA NO SÖGA") ---
  public getProfileActivities(userId: string, viewerId?: string): ProfileActivity[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
      const all: ProfileActivity[] = raw ? JSON.parse(raw) : INITIAL_PROFILE_ACTIVITIES;
      const userActivities = all.filter((a) => a.user_id === userId);

      // If viewer is owner, show everything
      if (!viewerId || viewerId === userId) {
        return userActivities;
      }

      const targetUser = this.getUserById(userId);
      const isViewerFollower = this.isFollowing(viewerId, userId);

      // Visibility filter
      return userActivities.filter((a) => {
        if (targetUser?.is_private && !isViewerFollower) {
          return false;
        }
        if (a.visibility === 'PRIVATE') return false;
        if (a.visibility === 'FOLLOWERS' && !isViewerFollower) return false;
        return true;
      });
    } catch {
      return INITIAL_PROFILE_ACTIVITIES;
    }
  }

  public logProfileActivity(
    userId: string,
    event_type: ActivityEventType,
    entity_type: any,
    entity_id: string,
    metadata: Record<string, any>,
    visibility: VisibilityLevel = 'PUBLIC'
  ): ProfileActivity {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    const all: ProfileActivity[] = raw ? JSON.parse(raw) : INITIAL_PROFILE_ACTIVITIES;

    const newAct: ProfileActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      user_id: userId,
      event_type,
      entity_type,
      entity_id,
      metadata,
      created_at: new Date().toISOString(),
      visibility,
    };

    all.unshift(newAct);
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(all));
    this.notify();
    return newAct;
  }

  // --- CURRENTLY READING & COMPLETED WORKS ---
  public getCurrentlyReading(userId?: string): { progress: ReadingProgress; series: Series; chapter: Chapter }[] {
    const targetUserId = userId || this.getCurrentUser().id;
    const allProgress = this.getProgress(targetUserId);
    const allSeries = this.getSeries();
    const allChapters = this.getChapters();

    // Find progress items that are in progress (not completed)
    const inProgress = allProgress
      .filter((p) => !p.completed)
      .sort((a, b) => new Date(b.last_read_at).getTime() - new Date(a.last_read_at).getTime());

    const result: { progress: ReadingProgress; series: Series; chapter: Chapter }[] = [];
    inProgress.forEach((p) => {
      const s = allSeries.find((item) => item.id === p.series_id);
      const c = allChapters.find((item) => item.id === p.chapter_id);
      if (s && c) {
        result.push({ progress: p, series: s, chapter: c });
      }
    });

    return result;
  }

  public getCompletedSeries(userId?: string): { series: Series; completedAt?: string; rating?: number }[] {
    const targetUserId = userId || this.getCurrentUser().id;
    const library = this.getLibrary(targetUserId);
    const allSeries = this.getSeries();
    const completedItems = library.filter((item) => item.status === 'COMPLETED');

    return completedItems
      .map((item) => {
        const series = allSeries.find((s) => s.id === item.series_id);
        if (!series) return null;
        return {
          series,
          completedAt: item.updated_at,
          rating: series.score || series.rating_avg,
        };
      })
      .filter(Boolean) as { series: Series; completedAt?: string; rating?: number }[];
  }

  // --- DETAILED READER STATISTICS & ERA DO LEITOR ---
  public getReaderDetailedStats(userId: string): ReaderDetailedStats {
    const user = this.getUserById(userId) || this.getCurrentUser();
    const progressList = this.getProgress(userId);
    const library = this.getLibrary(userId);
    const comments = this.getComments().filter((c) => c.user_id === userId);
    const collections = this.getCollections(userId);
    const badges = this.getUserBadges(userId);
    const followers = this.getFollowers(userId);
    const following = this.getFollowing(userId);
    const allSeries = this.getSeries();

    const chaptersRead = user.chapters_read_count || progressList.filter((p) => p.completed).length;
    const pagesRead = chaptersRead * 22; // ~22 pages per chapter avg
    const estimatedHours = Math.max(1, Math.round((chaptersRead * 14) / 60)); // ~14 minutes per chapter

    const startedCount = user.series_started_count || progressList.length;
    const completedCount = user.series_completed_count || library.filter((l) => l.status === 'COMPLETED').length;
    const onHoldCount = library.filter((l) => l.status === 'ON_HOLD').length;
    const droppedCount = library.filter((l) => l.status === 'DROPPED').length;
    const favsCount = library.filter((l) => l.is_favorite).length;
    const wantToReadCount = library.filter((l) => l.status === 'WANT_TO_READ').length;

    // Genres analysis
    const genreCounts: Record<string, number> = {};
    let totalGenreHits = 0;
    const formatCounts: Record<string, number> = {
      MANGA: 0,
      MANHWA: 0,
      MANHUA: 0,
      WEBTOON: 0,
      HQ: 0,
      COMIC: 0,
      GRAPHIC_NOVEL: 0,
      OTHER: 0,
    };
    const authorCounts: Record<string, number> = {};
    const artistCounts: Record<string, number> = {};

    library.forEach((item) => {
      const s = allSeries.find((ser) => ser.id === item.series_id);
      if (s) {
        s.genres.forEach((g) => {
          genreCounts[g] = (genreCounts[g] || 0) + 1;
          totalGenreHits++;
        });
        if (formatCounts[s.type] !== undefined) {
          formatCounts[s.type]++;
        }
        if (s.author) {
          authorCounts[s.author] = (authorCounts[s.author] || 0) + 1;
        }
        if (s.artist) {
          artistCounts[s.artist] = (artistCounts[s.artist] || 0) + 1;
        }
      }
    });

    // Top genres
    const topGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: totalGenreHits > 0 ? Math.round((count / totalGenreHits) * 100) : 0,
      }));

    if (topGenres.length === 0) {
      topGenres.push(
        { genre: 'Dark Fantasy', count: 18, percentage: 38 },
        { genre: 'Ação', count: 14, percentage: 29 },
        { genre: 'Histórico', count: 9, percentage: 19 },
        { genre: 'Ficção Científica', count: 7, percentage: 14 }
      );
    }

    const formatsDist = Object.entries(formatCounts)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => ({
        type: type as any,
        count,
        percentage: library.length > 0 ? Math.round((count / library.length) * 100) : 25,
      }));

    if (formatsDist.length === 0) {
      formatsDist.push(
        { type: 'MANGA', count: 18, percentage: 50 },
        { type: 'MANHWA', count: 11, percentage: 30 },
        { type: 'WEBTOON', count: 5, percentage: 14 },
        { type: 'HQ', count: 2, percentage: 6 }
      );
    }

    const mostReadAuthors = Object.entries(authorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([author, count]) => ({ author, count }));

    if (mostReadAuthors.length === 0) {
      mostReadAuthors.push(
        { author: 'Eun-woo Park', count: 8 },
        { author: 'Kenji Takahashi', count: 6 },
        { author: 'Helena Siqueira', count: 4 }
      );
    }

    const mostReadArtists = Object.entries(artistCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([artist, count]) => ({ artist, count }));

    if (mostReadArtists.length === 0) {
      mostReadArtists.push(
        { artist: 'Studio Mirage', count: 9 },
        { artist: 'Kenji Takahashi', count: 6 },
        { artist: 'Helena Siqueira', count: 4 }
      );
    }

    return {
      chapters_read: chaptersRead,
      pages_read: pagesRead,
      series_started: startedCount,
      series_completed: completedCount,
      series_on_hold: onHoldCount,
      series_dropped: droppedCount,
      estimated_reading_hours: estimatedHours,
      active_days_count: Math.min(180, Math.max(14, Math.round(chaptersRead / 8))),
      current_reading_streak: 12,
      longest_reading_streak: 28,

      library_total: library.length || 28,
      favorites_count: favsCount || 8,
      want_to_read_count: wantToReadCount || 12,

      comments_count: user.comments_count || comments.length,
      ratings_count: Math.max(14, completedCount + 5),
      lists_count: collections.length,
      badges_earned_count: badges.length,
      followers_count: followers.length,
      following_count: following.length,

      top_genres: topGenres,
      formats_distribution: formatsDist,
      most_read_authors: mostReadAuthors,
      most_read_artists: mostReadArtists,

      activity_by_year: [
        { year: 2026, chapters: Math.round(chaptersRead * 0.42), works: 14 },
        { year: 2025, chapters: Math.round(chaptersRead * 0.38), works: 19 },
        { year: 2024, chapters: Math.round(chaptersRead * 0.15), works: 11 },
        { year: 2023, chapters: Math.round(chaptersRead * 0.05), works: 4 },
      ],
      activity_by_month: [
        { month: 'Jan', chapters: 34 },
        { month: 'Fev', chapters: 42 },
        { month: 'Mar', chapters: 68 },
        { month: 'Abr', chapters: 55 },
        { month: 'Mai', chapters: 71 },
        { month: 'Jun', chapters: 89 },
        { month: 'Jul', chapters: 94 },
        { month: 'Ago', chapters: 81 },
        { month: 'Set', chapters: 62 },
      ],
      activity_by_day_of_week: [
        { day: 'Seg', chapters: 18 },
        { day: 'Ter', chapters: 22 },
        { day: 'Qua', chapters: 25 },
        { day: 'Qui', chapters: 31 },
        { day: 'Sex', chapters: 58 },
        { day: 'Sáb', chapters: 84 },
        { day: 'Dom', chapters: 76 },
      ],
      activity_by_hour: [
        { hour: 'Madrugada (00h-05h)', count: 32 },
        { hour: 'Manhã (06h-11h)', count: 18 },
        { hour: 'Tarde (12h-17h)', count: 24 },
        { hour: 'Noite (18h-23h)', count: 68 },
      ],

      annual_eras: [
        {
          year: 2026,
          title: 'A Era da Mestria & Imersão Noturna',
          chapters_read: Math.round(chaptersRead * 0.42),
          series_started: 16,
          series_completed: 12,
          badges_earned: 6,
          top_genre: 'Dark Fantasy',
          top_format: 'MANHWA',
          highlight: 'Recorde de maratonas no aplicativo e desbloqueio da marca de Veterano.',
        },
        {
          year: 2025,
          title: 'A Grande Travessia dos Manhwas',
          chapters_read: Math.round(chaptersRead * 0.38),
          series_started: 20,
          series_completed: 14,
          badges_earned: 8,
          top_genre: 'Ação & Fantasia',
          top_format: 'MANGA',
          highlight: 'Consolidação de leituras consecutivas aos finais de semana e resenhas ponderadas.',
        },
        {
          year: 2024,
          title: 'O Despertar do Colecionador',
          chapters_read: Math.round(chaptersRead * 0.15),
          series_started: 11,
          series_completed: 5,
          badges_earned: 4,
          top_genre: 'Histórico',
          top_format: 'MANGA',
          highlight: 'Criação das primeiras coleções públicas e interação com debates na comunidade.',
        },
        {
          year: 2023,
          title: 'Os Primeiros Passos no SÖGA',
          chapters_read: Math.round(chaptersRead * 0.05),
          series_started: 4,
          series_completed: 1,
          badges_earned: 3,
          top_genre: 'Samurai',
          top_format: 'MANGA',
          highlight: 'Entrada pioneira na plataforma e primeira página lida em Ventos de Edo.',
        },
      ],
    };
  }
}

export const sogaStorage = new SogaStorageService();
