import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  OWNER_EMAIL,
  storage,
} from './firebase';
import {
  AccountStatus,
  AppSettings,
  AuditLogItem,
  Bookmark,
  Chapter,
  ChapterPage,
  CommentItem,
  PageNote,
  ProcessingUploadJob,
  ReadingProgress,
  ReportItem,
  Series,
  StaffInvite,
  StaffRole,
  StaffRoleRecord,
  SuggestionItem,
  UserAccount,
  UserRole,
} from '../types';
import { sanitizeText, validateBrazilianPhone, validateUsername } from '../utils/validation';

const nowIso = () => new Date().toISOString();

function requireVerifiedAuth() {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) {
    throw new Error('Autenticação Google verificada é obrigatória para esta ação.');
  }
  return user;
}

export function isOwnerEmail(email?: string | null): boolean {
  return !!email && email.trim().toLowerCase() === OWNER_EMAIL;
}

export const yomiFirestore = {
  async resolveUserRole(uid: string, email?: string | null): Promise<UserRole> {
    if (isOwnerEmail(email)) return 'OWNER';
    try {
      const snap = await getDoc(doc(db, 'staffRoles', uid));
      if (snap.exists()) {
        const data = snap.data() as StaffRoleRecord;
        if (['OWNER', 'ADMIN', 'MODERATOR', 'EDITOR'].includes(data.role)) {
          return data.role;
        }
      }
    } catch {
      // Non-staff user or offline fallback
    }
    return 'READER';
  },

  async getUserAccount(uid: string): Promise<UserAccount | null> {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return null;
      return snap.data() as UserAccount;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  },

  async isUsernameAvailable(rawUsername: string): Promise<boolean> {
    const check = validateUsername(rawUsername);
    if (!check.valid) return false;
    try {
      const snap = await getDoc(doc(db, 'usernames', check.normalized));
      return !snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `usernames/${check.normalized}`);
    }
  },

  async completeAccountRegistration(input: {
    firstName: string;
    lastName: string;
    username: string;
    phone: string;
  }): Promise<UserAccount> {
    const user = requireVerifiedAuth();
    const firstName = sanitizeText(input.firstName, 60);
    const lastName = sanitizeText(input.lastName, 60);
    if (firstName.length < 2 || lastName.length < 2) {
      throw new Error('Nome e sobrenome devem ter ao menos 2 caracteres.');
    }

    const usernameCheck = validateUsername(input.username);
    if (!usernameCheck.valid) {
      throw new Error(usernameCheck.error || 'Apelido inválido.');
    }

    const phoneCheck = validateBrazilianPhone(input.phone);
    if (!phoneCheck.valid) {
      throw new Error(phoneCheck.error || 'Telefone inválido.');
    }

    const normalizedEmail = (user.email || '').trim().toLowerCase();
    const isOwner = isOwnerEmail(normalizedEmail);
    let assignedRole: UserRole = isOwner ? 'OWNER' : 'READER';

    // Check pending staff invite if not owner
    let inviteRole: Exclude<StaffRole, 'OWNER'> | null = null;
    if (!isOwner && normalizedEmail) {
      try {
        const inviteSnap = await getDoc(doc(db, 'staffInvites', normalizedEmail));
        if (inviteSnap.exists()) {
          const inviteData = inviteSnap.data() as StaffInvite;
          inviteRole = inviteData.role;
          assignedRole = inviteRole;
        }
      } catch {
        // Ignore if no invite exists
      }
    }

    const createdAt = nowIso();
    const account: UserAccount = {
      id: user.uid,
      uid: user.uid,
      username: usernameCheck.normalized,
      first_name: firstName,
      last_name: lastName,
      full_name: `${firstName} ${lastName}`,
      email: normalizedEmail,
      phone: phoneCheck.formatted,
      avatar_url: user.photoURL || '',
      bio: '',
      role: assignedRole,
      status: 'ACTIVE',
      reading_time_minutes: 0,
      chapters_read_count: 0,
      created_at: createdAt,
      updated_at: createdAt,
    };

    try {
      await runTransaction(db, async (tx) => {
        const usernameRef = doc(db, 'usernames', usernameCheck.normalized);
        const userRef = doc(db, 'users', user.uid);
        const existingUsername = await tx.get(usernameRef);
        if (existingUsername.exists()) {
          throw new Error('Este apelido público (@username) já está em uso.');
        }
        const existingUser = await tx.get(userRef);
        if (existingUser.exists()) {
          throw new Error('Sua conta já possui um cadastro concluído.');
        }

        tx.set(usernameRef, {
          uid: user.uid,
          username: usernameCheck.normalized,
          created_at: createdAt,
        });

        tx.set(userRef, account);

        if (isOwner) {
          tx.set(doc(db, 'staffRoles', user.uid), {
            uid: user.uid,
            email: normalizedEmail,
            role: 'OWNER',
            assigned_by: user.uid,
            updated_at: createdAt,
          });
        } else if (inviteRole) {
          tx.set(doc(db, 'staffRoles', user.uid), {
            uid: user.uid,
            email: normalizedEmail,
            role: inviteRole,
            assigned_by: 'INVITE',
            updated_at: createdAt,
          });
          tx.delete(doc(db, 'staffInvites', normalizedEmail));
        }
      });
      return account;
    } catch (error) {
      if (error instanceof Error && error.message.includes('apelido')) throw error;
      if (error instanceof Error && error.message.includes('cadastro')) throw error;
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    }
  },

  async claimPendingStaffInviteIfAny(uid: string, email: string): Promise<UserRole> {
    const normalizedEmail = email.trim().toLowerCase();
    if (isOwnerEmail(normalizedEmail)) {
      const existingRoleSnap = await getDoc(doc(db, 'staffRoles', uid));
      if (!existingRoleSnap.exists()) {
        try {
          await setDoc(doc(db, 'staffRoles', uid), {
            uid,
            email: normalizedEmail,
            role: 'OWNER',
            assigned_by: uid,
            updated_at: nowIso(),
          });
        } catch {
          // Ignore if already handled
        }
      }
      return 'OWNER';
    }

    try {
      const inviteRef = doc(db, 'staffInvites', normalizedEmail);
      const inviteSnap = await getDoc(inviteRef);
      if (inviteSnap.exists()) {
        const invite = inviteSnap.data() as StaffInvite;
        const ts = nowIso();
        await setDoc(doc(db, 'staffRoles', uid), {
          uid,
          email: normalizedEmail,
          role: invite.role,
          assigned_by: invite.invited_by,
          updated_at: ts,
        });
        await deleteDoc(inviteRef);
        return invite.role;
      }
    } catch {
      // No pending invite
    }

    return this.resolveUserRole(uid, normalizedEmail);
  },

  async updateOwnProfile(input: {
    firstName: string;
    lastName: string;
    phone: string;
    bio: string;
    avatarUrl: string;
  }): Promise<void> {
    const user = requireVerifiedAuth();
    const firstName = sanitizeText(input.firstName, 60);
    const lastName = sanitizeText(input.lastName, 60);
    const phoneCheck = validateBrazilianPhone(input.phone);
    if (!phoneCheck.valid) {
      throw new Error(phoneCheck.error || 'Telefone inválido.');
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        first_name: firstName,
        last_name: lastName,
        full_name: `${firstName} ${lastName}`,
        phone: phoneCheck.formatted,
        bio: sanitizeText(input.bio, 240),
        avatar_url: sanitizeText(input.avatarUrl, 500),
        updated_at: nowIso(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  },

  async uploadUserAvatar(file: File): Promise<string> {
    const user = requireVerifiedAuth();
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      throw new Error('Formato não suportado. Use PNG, JPEG ou WebP.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('A imagem deve ter no máximo 5 MB.');
    }
    const ext = file.name.split('.').pop() || 'webp';
    const fileRef = ref(storage, `users/${user.uid}/avatar/avatar_${Date.now()}.${ext}`);
    await uploadBytes(fileRef, file, { contentType: file.type });
    return getDownloadURL(fileRef);
  },

  async incrementReadingMetrics(minutesDelta: number, chaptersDelta: number): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    if (minutesDelta <= 0 && chaptersDelta <= 0) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        reading_time_minutes: increment(Math.max(0, Math.round(minutesDelta))),
        chapters_read_count: increment(Math.max(0, Math.round(chaptersDelta))),
        updated_at: nowIso(),
      });
    } catch {
      // Best effort metrics sync
    }
  },

  async listAllAccountsForAdmin(): Promise<UserAccount[]> {
    try {
      const q = query(collection(db, 'users'), orderBy('created_at', 'desc'), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as UserAccount);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  },

  async setUserAccountStatus(targetUid: string, status: AccountStatus): Promise<void> {
    const actor = requireVerifiedAuth();
    try {
      await updateDoc(doc(db, 'users', targetUid), {
        status,
        updated_at: nowIso(),
      });
      await this.appendAuditLog({
        action: 'USER_STATUS_CHANGE',
        targetType: 'USER',
        targetId: targetUid,
        details: `Status alterado para ${status} por ${actor.email}`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
    }
  },

  // =========================================================================
  // Staff & RBAC (OWNER ONLY)
  // =========================================================================
  async listStaffRoles(): Promise<StaffRoleRecord[]> {
    try {
      const snap = await getDocs(query(collection(db, 'staffRoles'), limit(100)));
      return snap.docs.map((d) => d.data() as StaffRoleRecord);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'staffRoles');
    }
  },

  async listStaffInvites(): Promise<StaffInvite[]> {
    try {
      const snap = await getDocs(query(collection(db, 'staffInvites'), limit(100)));
      return snap.docs.map((d) => d.data() as StaffInvite);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'staffInvites');
    }
  },

  async inviteStaff(email: string, role: Exclude<StaffRole, 'OWNER'>): Promise<void> {
    const actor = requireVerifiedAuth();
    const normalized = email.trim().toLowerCase();
    if (!normalized || isOwnerEmail(normalized)) {
      throw new Error('E-mail inválido ou reservado ao proprietário.');
    }
    try {
      await setDoc(doc(db, 'staffInvites', normalized), {
        email: normalized,
        role,
        invited_by: actor.uid,
        created_at: nowIso(),
      });
      await this.appendAuditLog({
        action: 'STAFF_INVITE',
        targetType: 'STAFF_INVITE',
        targetId: normalized,
        details: `Convite criado para ${normalized} com papel ${role}`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `staffInvites/${normalized}`);
    }
  },

  async revokeStaffInvite(email: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    try {
      await deleteDoc(doc(db, 'staffInvites', normalized));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `staffInvites/${normalized}`);
    }
  },

  async updateStaffRole(
    targetUid: string,
    targetEmail: string,
    nextRole: StaffRole | 'READER',
  ): Promise<void> {
    const actor = requireVerifiedAuth();
    if (isOwnerEmail(targetEmail)) {
      throw new Error('O proprietário principal não pode ser rebaixado ou removido.');
    }
    try {
      if (nextRole === 'READER') {
        await deleteDoc(doc(db, 'staffRoles', targetUid));
      } else {
        await setDoc(doc(db, 'staffRoles', targetUid), {
          uid: targetUid,
          email: targetEmail.trim().toLowerCase(),
          role: nextRole,
          assigned_by: actor.uid,
          updated_at: nowIso(),
        });
      }
      await updateDoc(doc(db, 'users', targetUid), {
        role: nextRole,
        updated_at: nowIso(),
      });
      await this.appendAuditLog({
        action: 'STAFF_ROLE_UPDATE',
        targetType: 'STAFF_ROLE',
        targetId: targetUid,
        details: `Papel de ${targetEmail} alterado para ${nextRole}`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `staffRoles/${targetUid}`);
    }
  },

  // =========================================================================
  // Catalog: Series, Chapters & Pages
  // =========================================================================
  async listSeries(includeUnpublished = false): Promise<Series[]> {
    try {
      const q = includeUnpublished
        ? query(collection(db, 'series'), limit(120))
        : query(collection(db, 'series'), where('published', '==', true), limit(120));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => d.data() as Series)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'series');
    }
  },

  async upsertSeries(series: Series): Promise<Series> {
    requireVerifiedAuth();
    const ts = nowIso();
    const payload: Series = {
      ...series,
      title: sanitizeText(series.title, 120),
      synopsis: sanitizeText(series.synopsis, 2000),
      author: sanitizeText(series.author, 100),
      genres: (series.genres || []).slice(0, 10),
      created_at: series.created_at || ts,
      updated_at: ts,
    };
    try {
      await setDoc(doc(db, 'series', payload.id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `series/${payload.id}`);
    }
  },

  async uploadSeriesCover(seriesId: string, file: File): Promise<string> {
    requireVerifiedAuth();
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      throw new Error('Capa deve estar em PNG, JPEG ou WebP.');
    }
    if (file.size > 8 * 1024 * 1024) {
      throw new Error('A capa deve ter no máximo 8 MB.');
    }
    const ext = file.name.split('.').pop() || 'webp';
    const storageRef = ref(storage, `series/${seriesId}/covers/cover_${Date.now()}.${ext}`);
    await uploadBytes(storageRef, file, { contentType: file.type });
    return getDownloadURL(storageRef);
  },

  async deleteSeries(seriesId: string): Promise<void> {
    requireVerifiedAuth();
    try {
      await deleteDoc(doc(db, 'series', seriesId));
      await this.appendAuditLog({
        action: 'SERIES_DELETE',
        targetType: 'SERIES',
        targetId: seriesId,
        details: `Obra ${seriesId} removida do catálogo`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `series/${seriesId}`);
    }
  },

  async listChaptersBySeries(seriesId: string, includeDrafts = false): Promise<Chapter[]> {
    try {
      const q = includeDrafts
        ? query(collection(db, 'chapters'), where('series_id', '==', seriesId), limit(200))
        : query(
            collection(db, 'chapters'),
            where('series_id', '==', seriesId),
            where('published', '==', true),
            limit(200),
          );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => d.data() as Chapter)
        .sort((a, b) => a.number - b.number);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `chapters?series_id=${seriesId}`);
    }
  },

  async upsertChapter(chapter: Chapter): Promise<Chapter> {
    requireVerifiedAuth();
    const payload: Chapter = {
      ...chapter,
      title: sanitizeText(chapter.title, 160),
      created_at: chapter.created_at || nowIso(),
      updated_at: nowIso(),
    };
    try {
      await setDoc(doc(db, 'chapters', payload.id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chapters/${payload.id}`);
    }
  },

  async deleteChapter(chapterId: string): Promise<void> {
    requireVerifiedAuth();
    try {
      await deleteDoc(doc(db, 'chapters', chapterId));
      await deleteDoc(doc(db, 'chapterPages', chapterId)).catch(() => {});
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `chapters/${chapterId}`);
    }
  },

  async getChapterPages(chapterId: string): Promise<ChapterPage[]> {
    requireVerifiedAuth();
    try {
      const snap = await getDoc(doc(db, 'chapterPages', chapterId));
      if (!snap.exists()) return [];
      const data = snap.data() as { pages?: ChapterPage[] };
      return (data.pages || []).slice().sort((a, b) => a.page_number - b.page_number);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `chapterPages/${chapterId}`);
    }
  },

  async saveChapterPages(
    chapterId: string,
    seriesId: string,
    published: boolean,
    pages: ChapterPage[],
  ): Promise<void> {
    requireVerifiedAuth();
    try {
      await setDoc(doc(db, 'chapterPages', chapterId), {
        chapter_id: chapterId,
        series_id: seriesId,
        published,
        pages,
        updated_at: nowIso(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chapterPages/${chapterId}`);
    }
  },

  async uploadChapterPageBlob(
    seriesId: string,
    chapterId: string,
    pageNumber: number,
    blob: Blob,
  ): Promise<{ imageUrl: string; storagePath: string }> {
    requireVerifiedAuth();
    const padded = String(pageNumber).padStart(4, '0');
    const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp';
    const storagePath = `series/${seriesId}/chapters/${chapterId}/pages/page_${padded}.${ext}`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, { contentType: blob.type || 'image/webp' });
    const imageUrl = await getDownloadURL(storageRef);
    return { imageUrl, storagePath };
  },

  // =========================================================================
  // Reader Progress, Bookmarks, Page Notes & Ratings
  // =========================================================================
  async listUserProgress(uid: string): Promise<ReadingProgress[]> {
    try {
      const q = query(collection(db, 'readingProgress'), where('user_id', '==', uid), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as ReadingProgress);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'readingProgress');
    }
  },

  async saveReadingProgress(progress: ReadingProgress): Promise<void> {
    const user = requireVerifiedAuth();
    const id = `${user.uid}_${progress.chapter_id}`;
    try {
      await setDoc(doc(db, 'readingProgress', id), {
        ...progress,
        id,
        user_id: user.uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `readingProgress/${id}`);
    }
  },

  async listUserBookmarks(uid: string): Promise<Bookmark[]> {
    try {
      const q = query(collection(db, 'bookmarks'), where('user_id', '==', uid), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as Bookmark);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'bookmarks');
    }
  },

  async saveBookmark(bm: Bookmark): Promise<void> {
    const user = requireVerifiedAuth();
    try {
      await setDoc(doc(db, 'bookmarks', bm.id), { ...bm, user_id: user.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `bookmarks/${bm.id}`);
    }
  },

  async deleteBookmark(id: string): Promise<void> {
    requireVerifiedAuth();
    try {
      await deleteDoc(doc(db, 'bookmarks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `bookmarks/${id}`);
    }
  },

  async listUserPageNotes(uid: string): Promise<PageNote[]> {
    try {
      const q = query(collection(db, 'pageNotes'), where('user_id', '==', uid), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as PageNote);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'pageNotes');
    }
  },

  async savePageNote(note: PageNote): Promise<void> {
    const user = requireVerifiedAuth();
    try {
      await setDoc(doc(db, 'pageNotes', note.id), {
        ...note,
        user_id: user.uid,
        text: sanitizeText(note.text, 1200),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `pageNotes/${note.id}`);
    }
  },

  async deletePageNote(id: string): Promise<void> {
    requireVerifiedAuth();
    try {
      await deleteDoc(doc(db, 'pageNotes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `pageNotes/${id}`);
    }
  },

  async rateSeries(seriesId: string, score: number): Promise<void> {
    const user = requireVerifiedAuth();
    const clamped = Math.max(1, Math.min(5, Math.round(score)));
    const ratingId = `${seriesId}_${user.uid}`;
    try {
      await setDoc(doc(db, 'ratings', ratingId), {
        series_id: seriesId,
        user_id: user.uid,
        score: clamped,
        updated_at: nowIso(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `ratings/${ratingId}`);
    }
  },

  // =========================================================================
  // Comments, Reports & Community Suggestions
  // =========================================================================
  async listComments(
    seriesId: string,
    chapterId?: string | null,
    includeModerated = false,
  ): Promise<CommentItem[]> {
    try {
      const q = includeModerated
        ? query(collection(db, 'comments'), where('series_id', '==', seriesId), limit(150))
        : query(
            collection(db, 'comments'),
            where('series_id', '==', seriesId),
            where('status', '==', 'VISIBLE'),
            limit(150),
          );
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => d.data() as CommentItem);
      const filtered = chapterId
        ? items.filter((c) => c.chapter_id === chapterId)
        : items.filter((c) => !c.chapter_id);
      return filtered.sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'comments');
    }
  },

  async createComment(input: {
    seriesId: string;
    chapterId?: string | null;
    username: string;
    userAvatar?: string;
    content: string;
    isSpoiler?: boolean;
  }): Promise<CommentItem> {
    const user = requireVerifiedAuth();
    const content = sanitizeText(input.content, 1000);
    if (!content) throw new Error('Escreva um comentário antes de enviar.');

    const id = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const item: CommentItem = {
      id,
      series_id: input.seriesId,
      chapter_id: input.chapterId || null,
      user_id: user.uid,
      username: input.username,
      user_avatar: input.userAvatar || '',
      content,
      is_spoiler: !!input.isSpoiler,
      status: 'VISIBLE',
      likes_count: 0,
      created_at: nowIso(),
    };
    try {
      await setDoc(doc(db, 'comments', id), item);
      return item;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `comments/${id}`);
    }
  },

  async moderateComment(commentId: string, status: 'VISIBLE' | 'HIDDEN' | 'DELETED'): Promise<void> {
    requireVerifiedAuth();
    try {
      await updateDoc(doc(db, 'comments', commentId), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `comments/${commentId}`);
    }
  },

  async deleteComment(commentId: string): Promise<void> {
    requireVerifiedAuth();
    try {
      await deleteDoc(doc(db, 'comments', commentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `comments/${commentId}`);
    }
  },

  async listReports(maxCount = 100): Promise<ReportItem[]> {
    try {
      const snap = await getDocs(query(collection(db, 'reports'), limit(maxCount)));
      return snap.docs
        .map((d) => d.data() as ReportItem)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'reports');
    }
  },

  async createReport(input: {
    reporterUsername: string;
    targetType: 'COMMENT' | 'SERIES' | 'CHAPTER';
    targetId: string;
    seriesId?: string;
    reason: string;
  }): Promise<void> {
    const user = requireVerifiedAuth();
    const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const report: ReportItem = {
      id,
      reporter_id: user.uid,
      reporter_username: input.reporterUsername,
      target_type: input.targetType,
      target_id: input.targetId,
      series_id: input.seriesId,
      reason: sanitizeText(input.reason, 500),
      status: 'OPEN',
      created_at: nowIso(),
    };
    try {
      await setDoc(doc(db, 'reports', id), report);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
    }
  },

  async resolveReport(reportId: string, status: 'RESOLVED' | 'DISMISSED'): Promise<void> {
    const actor = requireVerifiedAuth();
    try {
      await updateDoc(doc(db, 'reports', reportId), {
        status,
        resolved_by: actor.uid,
        updated_at: nowIso(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
    }
  },

  async listSuggestions(): Promise<SuggestionItem[]> {
    try {
      const snap = await getDocs(query(collection(db, 'suggestions'), limit(120)));
      const suggestions = snap.docs.map((d) => d.data() as SuggestionItem);
      const currentUid = auth.currentUser?.uid;
      let votedIds = new Set<string>();
      if (currentUid && auth.currentUser?.emailVerified) {
        try {
          const votesSnap = await getDocs(
            query(collection(db, 'suggestionVotes'), where('user_id', '==', currentUid), limit(150)),
          );
          votedIds = new Set(votesSnap.docs.map((v) => String(v.data().suggestion_id)));
        } catch {
          // ignore
        }
      }
      return suggestions
        .map((s) => ({ ...s, voted_by_me: votedIds.has(s.id) }))
        .sort((a, b) => b.votes_count - a.votes_count || b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'suggestions');
    }
  },

  async createSuggestion(input: {
    username: string;
    title: string;
    description: string;
    category: 'OBRA' | 'RECURSO' | 'CORRECAO';
  }): Promise<SuggestionItem> {
    const user = requireVerifiedAuth();
    const id = `sug_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const ts = nowIso();
    const suggestion: SuggestionItem = {
      id,
      user_id: user.uid,
      username: input.username,
      title: sanitizeText(input.title, 120),
      description: sanitizeText(input.description, 1500),
      category: input.category,
      status: 'PENDENTE',
      votes_count: 1,
      created_at: ts,
      updated_at: ts,
    };
    try {
      await setDoc(doc(db, 'suggestions', id), suggestion);
      await setDoc(doc(db, 'suggestionVotes', `${id}_${user.uid}`), {
        suggestion_id: id,
        user_id: user.uid,
        created_at: ts,
      });
      return { ...suggestion, voted_by_me: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `suggestions/${id}`);
    }
  },

  async voteSuggestion(suggestionId: string): Promise<boolean> {
    const user = requireVerifiedAuth();
    const voteDocId = `${suggestionId}_${user.uid}`;
    try {
      return await runTransaction(db, async (tx) => {
        const sugRef = doc(db, 'suggestions', suggestionId);
        const voteRef = doc(db, 'suggestionVotes', voteDocId);
        const [sugSnap, voteSnap] = await Promise.all([tx.get(sugRef), tx.get(voteRef)]);
        if (!sugSnap.exists()) throw new Error('Sugestão não encontrada.');
        const currentVotes = Number(sugSnap.data().votes_count || 0);
        if (voteSnap.exists()) {
          tx.delete(voteRef);
          tx.update(sugRef, {
            votes_count: Math.max(0, currentVotes - 1),
            updated_at: nowIso(),
          });
          return false;
        } else {
          tx.set(voteRef, {
            suggestion_id: suggestionId,
            user_id: user.uid,
            created_at: nowIso(),
          });
          tx.update(sugRef, {
            votes_count: currentVotes + 1,
            updated_at: nowIso(),
          });
          return true;
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `suggestions/${suggestionId}`);
    }
  },

  async updateSuggestionAdmin(
    suggestionId: string,
    status: SuggestionItem['status'],
    adminResponse?: string,
  ): Promise<void> {
    requireVerifiedAuth();
    try {
      await updateDoc(doc(db, 'suggestions', suggestionId), {
        status,
        admin_response: sanitizeText(adminResponse || '', 500),
        updated_at: nowIso(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `suggestions/${suggestionId}`);
    }
  },

  // =========================================================================
  // Upload Jobs, Audit Logs & Platform Settings
  // =========================================================================
  async listProcessingUploads(): Promise<ProcessingUploadJob[]> {
    try {
      const snap = await getDocs(query(collection(db, 'uploads'), limit(60)));
      return snap.docs
        .map((d) => d.data() as ProcessingUploadJob)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'uploads');
    }
  },

  async upsertProcessingUpload(job: ProcessingUploadJob): Promise<void> {
    try {
      await setDoc(doc(db, 'uploads', job.id), { ...job, updated_at: nowIso() });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `uploads/${job.id}`);
    }
  },

  async listAuditLogs(): Promise<AuditLogItem[]> {
    try {
      const snap = await getDocs(query(collection(db, 'auditLogs'), limit(120)));
      return snap.docs
        .map((d) => d.data() as AuditLogItem)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'auditLogs');
    }
  },

  async appendAuditLog(input: {
    action: string;
    targetType: string;
    targetId: string;
    details: string;
  }): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const role = await this.resolveUserRole(user.uid, user.email);
    const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'auditLogs', id), {
        id,
        actor_uid: user.uid,
        actor_email: user.email || '',
        actor_role: role,
        action: input.action,
        target_type: input.targetType,
        target_id: input.targetId,
        details: sanitizeText(input.details, 400),
        created_at: nowIso(),
      });
    } catch {
      // Do not break user flow if audit write fails
    }
  },

  async getAppSettings(): Promise<AppSettings> {
    const defaults: AppSettings = {
      id: 'platform',
      maintenance_mode: false,
      allow_new_registrations: true,
      adSenseReady: false,
      offline_downloads_enabled: true,
      comments_enabled: true,
      updated_at: nowIso(),
    };
    try {
      const snap = await getDoc(doc(db, 'appSettings', 'platform'));
      if (!snap.exists()) return defaults;
      return { ...defaults, ...(snap.data() as Partial<AppSettings>) };
    } catch {
      return defaults;
    }
  },

  async saveAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const actor = requireVerifiedAuth();
    const current = await this.getAppSettings();
    const next: AppSettings = {
      ...current,
      ...patch,
      id: 'platform',
      updated_at: nowIso(),
      updated_by: actor.uid,
    };
    try {
      await setDoc(doc(db, 'appSettings', 'platform'), next);
      await this.appendAuditLog({
        action: 'PLATFORM_SETTINGS_UPDATE',
        targetType: 'APP_SETTINGS',
        targetId: 'platform',
        details: `Flags atualizadas por ${actor.email}`,
      });
      return next;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'appSettings/platform');
    }
  },
};
