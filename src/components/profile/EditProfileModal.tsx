import React, { useState } from 'react';
import { X, Check, Camera, Image, Shield, Globe, Lock, Users } from 'lucide-react';
import { UserProfile, VisibilityLevel, UserVisibilitySettings } from '../../types';
import { sogaStorage } from '../../services/storage';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onUpdated: (updated: UserProfile) => void;
}

const PRESET_BANNERS = [
  {
    name: 'Nebulosa Sombria',
    url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1600&q=80',
  },
  {
    name: 'Biblioteca Vintage',
    url: 'https://images.unsplash.com/photo-1507842229447-0639e44efb60?auto=format&fit=crop&w=1600&q=80',
  },
  {
    name: 'Templo Sob o Luar',
    url: 'https://images.unsplash.com/photo-1528164344705-475426879c0d?auto=format&fit=crop&w=1600&q=80',
  },
  {
    name: 'Cyberpunk Carmesim',
    url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1600&q=80',
  },
];

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onUpdated,
}) => {
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username.replace(/^@/, ''));
  const [bio, setBio] = useState(user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url);
  const [bannerUrl, setBannerUrl] = useState(user.banner_url || PRESET_BANNERS[0].url);
  const [isPrivate, setIsPrivate] = useState(user.is_private || false);
  const [visibilitySettings, setVisibilitySettings] = useState<UserVisibilitySettings>(
    user.visibility_settings || {
      activity: 'PUBLIC',
      library: 'PUBLIC',
      stats: 'PUBLIC',
      history: 'PUBLIC',
      reviews: 'PUBLIC',
      followers: 'PUBLIC',
    }
  );
  const [activeTab, setActiveTab] = useState<'INFO' | 'BANNER' | 'PRIVACY'>('INFO');
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = `@${username.trim().replace(/^@/, '').toLowerCase().replace(/\s+/g, '.')}`;

    const updated = sogaStorage.updateUserProfile(user.id, {
      name: name.trim() || user.name,
      username: cleanUsername,
      bio: bio.trim(),
      avatar_url: avatarUrl.trim() || user.avatar_url,
      banner_url: bannerUrl,
      is_private: isPrivate,
      visibility_settings: visibilitySettings,
    });

    onUpdated(updated);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const updateVisibilityField = (field: keyof typeof visibilitySettings, val: VisibilityLevel) => {
    setVisibilitySettings((prev) => ({
      ...prev,
      [field]: val,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100">
              Editar Perfil do Leitor
            </h2>
            <p className="text-xs text-neutral-500">
              Personalize sua presença, biografia e controles de privacidade no SÖGA
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-neutral-200 dark:border-neutral-800 px-6 bg-neutral-50/50 dark:bg-neutral-900/50 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('INFO')}
            className={`py-3 px-3 border-b-2 transition-colors ${
              activeTab === 'INFO'
                ? 'border-neutral-900 dark:border-neutral-100 text-neutral-900 dark:text-neutral-100 font-semibold'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
            }`}
          >
            Identidade & Bio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('BANNER')}
            className={`py-3 px-3 border-b-2 transition-colors ${
              activeTab === 'BANNER'
                ? 'border-neutral-900 dark:border-neutral-100 text-neutral-900 dark:text-neutral-100 font-semibold'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
            }`}
          >
            Banner de Capa
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PRIVACY')}
            className={`py-3 px-3 border-b-2 transition-colors ${
              activeTab === 'PRIVACY'
                ? 'border-neutral-900 dark:border-neutral-100 text-neutral-900 dark:text-neutral-100 font-semibold'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
            }`}
          >
            Privacidade & Visibilidade
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'INFO' && (
            <div className="space-y-4">
              {/* Avatar Preview & URL */}
              <div className="flex items-center gap-4">
                <img
                  src={avatarUrl || user.avatar_url}
                  alt={name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-neutral-300 dark:border-neutral-700 bg-neutral-100"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = user.avatar_url;
                  }}
                />
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    URL do Avatar
                  </label>
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
                  />
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Nome de Exibição
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
                />
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Nome de Usuário (@identificador único)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs text-neutral-400 font-mono">@</span>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full text-xs pl-7 pr-3 py-2 font-mono rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
                  />
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Biografia do Leitor
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Compartilhe seus gêneros favoritos, autor predileto ou filosofia de leitura..."
                  maxLength={240}
                  className="w-full text-xs p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400 resize-none"
                />
                <span className="text-[11px] text-neutral-400 text-right block">
                  {bio.length}/240 caracteres
                </span>
              </div>
            </div>
          )}

          {activeTab === 'BANNER' && (
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                  Pré-visualização do Banner
                </span>
                <div className="h-28 rounded-xl overflow-hidden relative border border-neutral-200 dark:border-neutral-800">
                  <img
                    src={bannerUrl}
                    alt="Banner Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <span className="absolute bottom-2 left-3 text-[11px] font-medium text-white/90 drop-shadow-xs">
                    Pré-visualização do topo do perfil
                  </span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                  Escolha um tema artístico pré-definido:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_BANNERS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setBannerUrl(preset.url)}
                      className={`relative h-20 rounded-lg overflow-hidden border-2 text-left transition-all group ${
                        bannerUrl === preset.url
                          ? 'border-neutral-900 dark:border-white ring-2 ring-neutral-400'
                          : 'border-transparent hover:border-neutral-400'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-end p-2">
                        <span className="text-[11px] font-semibold text-white drop-shadow-xs">
                          {preset.name}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Ou insira uma URL de imagem personalizada:
                </label>
                <input
                  type="url"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
                />
              </div>
            </div>
          )}

          {activeTab === 'PRIVACY' && (
            <div className="space-y-4">
              {/* Private Account Toggle */}
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/30 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Lock size={15} className="text-amber-500" />
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      Perfil Fechado (Conta Privada)
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    Quando seu perfil estiver fechado, apenas seguidores aprovados por você poderão ver suas estatísticas, listas completas e atividades recentes.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-500 cursor-pointer mt-1"
                />
              </div>

              {/* Granular visibility controls */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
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
                    className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800/60 text-xs"
                  >
                    <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                      {item.label}
                    </span>
                    <select
                      value={visibilitySettings[item.key]}
                      onChange={(e) => updateVisibilityField(item.key, e.target.value as VisibilityLevel)}
                      className="text-xs py-1 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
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

          {/* Footer Save Actions */}
          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 transition-opacity flex items-center gap-1.5"
            >
              {saveSuccess ? (
                <>
                  <Check size={14} className="text-emerald-400" />
                  Salvo!
                </>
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
