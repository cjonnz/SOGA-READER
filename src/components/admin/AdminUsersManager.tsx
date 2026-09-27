import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  Shield, 
  ShieldAlert, 
  CheckCircle2, 
  Lock, 
  Unlock, 
  Eye, 
  Smartphone, 
  Clock, 
  BookOpen, 
  AlertTriangle 
} from 'lucide-react';
import { UserProfile, UserRole, UserStatus } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaButton } from '../ui/SogaButton';
import { SogaModal } from '../ui/SogaModal';

export const AdminUsersManager: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [blockModalUser, setBlockModalUser] = useState<UserProfile | null>(null);
  const [blockReason, setBlockReason] = useState('');

  const users = sogaStorage.getUsers();

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    }
    return true;
  });

  const handleConfirmBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockModalUser || !blockReason.trim()) return;

    sogaStorage.setUserStatus(blockModalUser.id, 'BLOCKED', blockReason.trim());
    setBlockModalUser(null);
    setBlockReason('');
  };

  const handleUnblock = (user: UserProfile) => {
    sogaStorage.setUserStatus(user.id, 'ACTIVE');
  };

  const handleRoleChange = (userId: string, newRole: UserRole) => {
    sogaStorage.setUserRole(userId, newRole);
  };

  return (
    <div className="space-y-6 font-sans text-xs sm:text-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Gerenciamento de Usuários & Permissões
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Controle de acessos, moderação de contas, papéis administrativos (RBAC) e status operacional.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SogaBadge variant="outline" size="xs">
            {users.length} usuários cadastrados
          </SogaBadge>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar por nome ou e-mail..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { key: 'ALL', label: 'Todos os Papéis' },
            { key: 'SUPER_ADMIN', label: 'Super Admins' },
            { key: 'EDITOR', label: 'Editores' },
            { key: 'MODERATOR', label: 'Moderadores' },
            { key: 'USER', label: 'Leitores' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setRoleFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                roleFilter === tab.key
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden bg-white dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Usuário</th>
                <th className="py-3 px-3">Papel (RBAC)</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Plataforma</th>
                <th className="py-3 px-3">Capítulos Lidos</th>
                <th className="py-3 px-3">Último Acesso</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={u.avatar_url}
                        alt={u.name}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-neutral-200 dark:border-neutral-700"
                      />
                      <div>
                        <strong className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                          {u.name}
                        </strong>
                        <span className="text-[11px] text-neutral-400 font-mono">
                          {u.email}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="bg-transparent text-xs font-semibold py-1 px-2 border border-neutral-200 dark:border-neutral-700 rounded focus:outline-none"
                    >
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      <option value="EDITOR">EDITOR</option>
                      <option value="MODERATOR">MODERATOR</option>
                      <option value="ANALYST">ANALYST</option>
                      <option value="READER">READER</option>
                    </select>
                  </td>

                  <td className="py-3 px-3">
                    <SogaBadge
                      variant={
                        u.status === 'ACTIVE'
                          ? 'success'
                          : u.status === 'BLOCKED'
                          ? 'danger'
                          : 'warning'
                      }
                      size="xs"
                    >
                      {u.status}
                    </SogaBadge>
                  </td>

                  <td className="py-3 px-3 text-neutral-600 dark:text-neutral-400">
                    <div className="flex items-center gap-1.5">
                      <Smartphone size={12} className="text-neutral-400" />
                      <span>{u.platform}</span>
                      <span className="text-[10px] text-neutral-400">({u.app_version})</span>
                    </div>
                  </td>

                  <td className="py-3 px-3 font-semibold text-neutral-900 dark:text-neutral-100">
                    {u.chapters_read_count}
                  </td>

                  <td className="py-3 px-3 text-neutral-500">
                    {new Date(u.last_active_at).toLocaleDateString('pt-BR')}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setSelectedUser(u)}
                        className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                        title="Ver Perfil Administrativo"
                      >
                        <Eye size={14} />
                      </button>

                      {u.status === 'BLOCKED' ? (
                        <button
                          onClick={() => handleUnblock(u)}
                          className="p-1.5 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-600"
                          title="Desbloquear Usuário"
                        >
                          <Unlock size={14} />
                        </button>
                      ) : (
                        <button
                          onClick={() => setBlockModalUser(u)}
                          className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-600"
                          title="Bloquear Usuário"
                        >
                          <Lock size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Profile Modal (Section 18) */}
      {selectedUser && (
        <SogaModal
          isOpen={true}
          onClose={() => setSelectedUser(null)}
          title="Ficha Administrativa do Usuário"
          subtitle={`ID: ${selectedUser.id}`}
          maxWidth="md"
        >
          <div className="space-y-4 font-sans text-xs">
            <div className="flex items-center gap-4 p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
              <img
                src={selectedUser.avatar_url}
                alt={selectedUser.name}
                className="w-14 h-14 rounded-full object-cover"
              />
              <div>
                <strong className="text-sm text-neutral-900 dark:text-neutral-100 block">
                  {selectedUser.name}
                </strong>
                <p className="text-neutral-500">{selectedUser.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <SogaBadge variant="default" size="xs">
                    {selectedUser.role}
                  </SogaBadge>
                  <SogaBadge variant={selectedUser.status === 'ACTIVE' ? 'success' : 'danger'} size="xs">
                    {selectedUser.status}
                  </SogaBadge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border border-neutral-200 dark:border-neutral-700 rounded">
                <span className="text-neutral-400 block text-[10px] uppercase">Capítulos Lidos</span>
                <strong className="text-base text-neutral-900 dark:text-neutral-100">
                  {selectedUser.chapters_read_count}
                </strong>
              </div>
              <div className="p-3 border border-neutral-200 dark:border-neutral-700 rounded">
                <span className="text-neutral-400 block text-[10px] uppercase">Obras Iniciadas</span>
                <strong className="text-base text-neutral-900 dark:text-neutral-100">
                  {selectedUser.series_started_count}
                </strong>
              </div>
              <div className="p-3 border border-neutral-200 dark:border-neutral-700 rounded">
                <span className="text-neutral-400 block text-[10px] uppercase">Comentários Feitos</span>
                <strong className="text-base text-neutral-900 dark:text-neutral-100">
                  {selectedUser.comments_count}
                </strong>
              </div>
              <div className="p-3 border border-neutral-200 dark:border-neutral-700 rounded">
                <span className="text-neutral-400 block text-[10px] uppercase">Data de Cadastro</span>
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  {new Date(selectedUser.created_at).toLocaleDateString('pt-BR')}
                </span>
              </div>
            </div>

            {selectedUser.blocked_reason && (
              <div className="p-3 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300">
                <strong className="block mb-1">Motivo do Bloqueio:</strong>
                <p>{selectedUser.blocked_reason}</p>
              </div>
            )}
          </div>
        </SogaModal>
      )}

      {/* Block Confirmation Modal (Section 19) */}
      {blockModalUser && (
        <SogaModal
          isOpen={true}
          onClose={() => setBlockModalUser(null)}
          title="Bloquear Conta de Usuário"
          subtitle={`Usuário: ${blockModalUser.name} (${blockModalUser.email})`}
          maxWidth="sm"
        >
          <form onSubmit={handleConfirmBlock} className="space-y-4 font-sans text-xs">
            <div className="p-3 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 flex gap-2">
              <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
              <span>
                O bloqueio impedirá imediatamente o acesso à leitura e comunidade. Uma justificativa é obrigatória para auditoria.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Justificativa Obrigatória *
              </label>
              <textarea
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Ex: Violação reiterada das diretrizes de spoilers e comentários ofensivos."
                rows={3}
                className="w-full p-2 border border-neutral-300 dark:border-neutral-700 rounded bg-transparent focus:outline-none"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <SogaButton variant="ghost" size="sm" onClick={() => setBlockModalUser(null)}>
                Cancelar
              </SogaButton>
              <SogaButton variant="primary" size="sm" type="submit" className="bg-rose-600 hover:bg-rose-700 text-white">
                Confirmar Bloqueio
              </SogaButton>
            </div>
          </form>
        </SogaModal>
      )}
    </div>
  );
};
