import React, { useState } from 'react';
import { X, UserCheck, UserPlus, Users, ShieldAlert, Check, UserX } from 'lucide-react';
import { UserProfile, FollowRequest } from '../../types';
import { sogaStorage } from '../../services/storage';

interface FollowersModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUser: UserProfile;
  currentUserId: string;
  onSelectUser: (user: UserProfile) => void;
}

export const FollowersModal: React.FC<FollowersModalProps> = ({
  isOpen,
  onClose,
  targetUser,
  currentUserId,
  onSelectUser,
}) => {
  const [tab, setTab] = useState<'FOLLOWERS' | 'FOLLOWING' | 'REQUESTS'>('FOLLOWERS');

  if (!isOpen) return null;

  const followers = sogaStorage.getFollowers(targetUser.id);
  const following = sogaStorage.getFollowing(targetUser.id);
  const pendingRequests = targetUser.id === currentUserId
    ? sogaStorage.getPendingFollowRequests(currentUserId)
    : [];

  const handleToggleFollow = (userToToggle: UserProfile) => {
    if (sogaStorage.isFollowing(currentUserId, userToToggle.id)) {
      sogaStorage.unfollowUser(currentUserId, userToToggle.id);
    } else {
      sogaStorage.followUser(currentUserId, userToToggle.id);
    }
  };

  const handleRespondRequest = (reqId: string, accept: boolean) => {
    sogaStorage.respondToFollowRequest(reqId, accept);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs font-sans">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-neutral-500" />
            <h2 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100">
              Conexões de {targetUser.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
          <button
            onClick={() => setTab('FOLLOWERS')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              tab === 'FOLLOWERS'
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
            }`}
          >
            Seguidores ({followers.length})
          </button>
          <button
            onClick={() => setTab('FOLLOWING')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              tab === 'FOLLOWING'
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
            }`}
          >
            Seguindo ({following.length})
          </button>
          {targetUser.id === currentUserId && pendingRequests.length > 0 && (
            <button
              onClick={() => setTab('REQUESTS')}
              className={`flex-1 py-3 text-center border-b-2 transition-colors text-amber-600 dark:text-amber-400 font-bold ${
                tab === 'REQUESTS'
                  ? 'border-amber-500'
                  : 'border-transparent'
              }`}
            >
              Pedidos ({pendingRequests.length})
            </button>
          )}
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs">
          {tab === 'FOLLOWERS' && (
            followers.length === 0 ? (
              <p className="text-center py-8 text-neutral-400">
                Nenhum seguidor ainda.
              </p>
            ) : (
              followers.map((u) => {
                const isUserFollowing = sogaStorage.isFollowing(currentUserId, u.id);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors"
                  >
                    <div
                      className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                      onClick={() => {
                        onSelectUser(u);
                        onClose();
                      }}
                    >
                      <img
                        src={u.avatar_url}
                        alt={u.name}
                        className="w-10 h-10 rounded-full object-cover border border-neutral-200 dark:border-neutral-700"
                      />
                      <div className="truncate">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
                          {u.name}
                        </span>
                        <span className="text-[11px] text-neutral-400 block font-mono">
                          {u.username}
                        </span>
                      </div>
                    </div>

                    {u.id !== currentUserId && (
                      <button
                        onClick={() => handleToggleFollow(u)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                          isUserFollowing
                            ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300'
                            : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90'
                        }`}
                      >
                        {isUserFollowing ? 'Seguindo' : 'Seguir'}
                      </button>
                    )}
                  </div>
                );
              })
            )
          )}

          {tab === 'FOLLOWING' && (
            following.length === 0 ? (
              <p className="text-center py-8 text-neutral-400">
                Não está seguindo ninguém no momento.
              </p>
            ) : (
              following.map((u) => {
                const isUserFollowing = sogaStorage.isFollowing(currentUserId, u.id);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors"
                  >
                    <div
                      className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                      onClick={() => {
                        onSelectUser(u);
                        onClose();
                      }}
                    >
                      <img
                        src={u.avatar_url}
                        alt={u.name}
                        className="w-10 h-10 rounded-full object-cover border border-neutral-200 dark:border-neutral-700"
                      />
                      <div className="truncate">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
                          {u.name}
                        </span>
                        <span className="text-[11px] text-neutral-400 block font-mono">
                          {u.username}
                        </span>
                      </div>
                    </div>

                    {u.id !== currentUserId && (
                      <button
                        onClick={() => handleToggleFollow(u)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                          isUserFollowing
                            ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300'
                            : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90'
                        }`}
                      >
                        {isUserFollowing ? 'Seguindo' : 'Seguir'}
                      </button>
                    )}
                  </div>
                );
              })
            )
          )}

          {tab === 'REQUESTS' && (
            pendingRequests.length === 0 ? (
              <p className="text-center py-8 text-neutral-400">
                Nenhum pedido pendente.
              </p>
            ) : (
              pendingRequests.map((req) => {
                const requester = sogaStorage.getUserById(req.requester_id);
                if (!requester) return null;
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/40"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <img
                        src={requester.avatar_url}
                        alt={requester.name}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div className="truncate">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
                          {requester.name}
                        </span>
                        <span className="text-[10px] text-neutral-400 block font-mono">
                          {requester.username}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleRespondRequest(req.id, true)}
                        className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
                        title="Aceitar pedido"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        onClick={() => handleRespondRequest(req.id, false)}
                        className="p-1.5 rounded-lg bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-300 transition-colors"
                        title="Recusar pedido"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>
      </div>
    </div>
  );
};
