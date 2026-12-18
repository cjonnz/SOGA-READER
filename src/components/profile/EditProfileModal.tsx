import React, { useState } from 'react';
import { X, Check, Upload, Lock, Loader2 } from 'lucide-react';
import { UserProfile, VisibilityLevel, UserVisibilitySettings } from '../../types';
import { sogaStorage } from '../../services/storage';
import { yomiFirestore } from '../../services/yomiFirestore';
import { useAuth } from '../../hooks/useAuth';
import { validateBrazilianPhone, formatBrazilianPhone } from '../../utils/validation';
import { toast } from '../ui/toaster';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onUpdated: (updated: UserProfile) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onUpdated,
}) => {
  const auth = useAuth();
  const [firstName, setFirstName] = useState(auth.profile?.first_name || user.name.split(' ')[0] || '');
  const [lastName, setLastName] = useState(auth.profile?.last_name || user.name.split(' ').slice(1).join(' ') || '');
  const [phone, setPhone] = useState(auth.profile?.phone || '');
  const [bio, setBio] = useState(auth.profile?.bio || user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(auth.profile?.avatar_url || user.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isPrivate, setIsPrivate] = useState(user.is_private || false);
  const [visibilitySettings, setVisibilitySettings] = useState<UserVisibilitySettings>(
    user.visibility_settings || {
      activity: 'PUBLIC',
      library: 'PUBLIC',
      stats: 'PUBLIC',
      history: 'PUBLIC',
      reviews: 'PUBLIC',
      followers: 'PUBLIC',
    },
  );
  const [activeTab, setActiveTab] = useState<'INFO' | 'PRIVACY'>('INFO');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setErrorMsg(null);
    try {
      const url = await yomiFirestore.uploadUserAvatar(file);
      setAvatarUrl(url);
      toast.success('Avatar enviado com sucesso!');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('Nome e sobrenome são obrigatórios.');
      return;
    }

    const phoneCheck = validateBrazilianPhone(phone);
    if (!phoneCheck.valid) {
      setErrorMsg(phoneCheck.error || 'Telefone inválido.');
      return;
    }

    setSaving(true);
    try {
      await yomiFirestore.updateOwnProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phoneCheck.formatted,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });

      const updated = sogaStorage.updateUserProfile(user.id, {
        name: `${firstName.trim()} ${lastName.trim()}`,
        bio: bio.trim(),
        avatar_url: avatarUrl.trim(),
        is_private: isPrivate,
        visibility_settings: visibilitySettings,
      });

      onUpdated(updated);
      setSaveSuccess(true);
      toast.success('Perfil atualizado!');
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar as alterações.');
    } finally {
      setSaving(false);
    }
  };

  const updateVisibilityField = (field: keyof typeof visibilitySettings, val: VisibilityLevel) => {
    setVisibilitySettings((prev) => ({
      ...prev,
      [field]: val,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden font-sans text-[var(--color-text)]">
        <div className="px-6 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Editar Perfil do Leitor</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Personalize sua presença, telefone, biografia e privacidade na YOMI
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex border-b border-[var(--color-border)] px-6 bg-[var(--color-background)]/40 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('INFO')}
            className={`py-3 px-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'INFO'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            Dados & Identidade
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PRIVACY')}
            className={`py-3 px-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'PRIVACY'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            Privacidade & Visibilidade
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {activeTab === 'INFO' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[var(--color-border)] bg-gradient-to-br from-[var(--color-purple)] to-[var(--color-primary)] flex items-center justify-center text-white font-display font-bold text-xl shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={firstName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{(auth.profile?.username || firstName || 'Y')[0].toUpperCase()}</span>
                  )}
                </div>

                <div className="flex-1 space-y-1.5">
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                    Avatar (Upload no Firebase Storage)
                  </label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] hover:border-[var(--color-primary)] text-xs font-medium cursor-pointer transition-colors">
                    {uploadingAvatar ? <Loader2 size={14} className="animate-spin text-[var(--color-primary)]" /> : <Upload size={14} className="text-[var(--color-primary)]" />}
                    <span>{uploadingAvatar ? 'Enviando...' : 'Escolher imagem do dispositivo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                      disabled={uploadingAvatar}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">Nome</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">Sobrenome</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                  Apelido Público (Imutável após registro)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs text-[var(--color-text-muted)] font-mono">@</span>
                  <input
                    type="text"
                    readOnly
                    value={auth.profile?.username || user.username}
                    className="w-full text-xs pl-7 pr-3 py-2 font-mono rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]/50 text-[var(--color-text-muted)] cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                  Telefone Celular (BR)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(formatBrazilianPhone(e.target.value))}
                  placeholder="(11) 99999-9999"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                  Biografia do Leitor
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Compartilhe seus gêneros favoritos ou estilo de leitura..."
                  maxLength={240}
                  className="w-full text-xs p-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] resize-none"
                />
                <span className="text-[11px] text-[var(--color-text-muted)] text-right block">
                  {bio.length}/240 caracteres
                </span>
              </div>
            </div>
          )}

          {activeTab === 'PRIVACY' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]/60 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Lock size={15} className="text-amber-400" />
                    <span className="text-xs font-bold">Perfil Fechado (Conta Privada)</span>
                  </div>
                  <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">
                    Restringe suas listas públicas e estatísticas visíveis a seguidores aprovados. E-mail e telefone sempre permanecem privados.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--color-primary)] cursor-pointer mt-1"
                />
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Visibilidade Individual de Módulos
                </h4>

                {[
                  { key: 'library' as const, label: 'Biblioteca & Obras Lendo' },
                  { key: 'stats' as const, label: 'Estatísticas & Horas Lidas' },
                  { key: 'activity' as const, label: 'Linha do Tempo de Atividades' },
                  { key: 'followers' as const, label: 'Lista de Seguidores e Seguindo' },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between py-2 border-b border-[var(--color-border)] text-xs"
                  >
                    <span className="font-medium">{item.label}</span>
                    <select
                      value={visibilitySettings[item.key]}
                      onChange={(e) => updateVisibilityField(item.key, e.target.value as VisibilityLevel)}
                      className="text-xs py-1 px-2 rounded border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]"
                    >
                      <option value="PUBLIC">Público</option>
                      <option value="FOLLOWERS">Apenas Seguidores</option>
                      <option value="PRIVATE">Somente Eu</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--color-border)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploadingAvatar}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white transition-opacity flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saveSuccess ? (
                <>
                  <Check size={14} className="text-white" />
                  Salvo!
                </>
              ) : saving ? (
                'Salvando...'
              ) : (
                'Salvar Alterações'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
