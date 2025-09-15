import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI, usersAPI } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Admin() {
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [creating, setCreating] = useState(false);
  const [newTeam, setNewTeam] = useState({
    name: '',
    description: '',
    teamLeaderId: '',
    department: '',
    location: ''
  });
  const [creatingLeader, setCreatingLeader] = useState(false);
  const [leaderForm, setLeaderForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: ''
  });
  const [postRegisterNotice, setPostRegisterNotice] = useState('');

  const canCreate = useMemo(() => {
    return (
      newTeam.name.trim().length > 0 &&
      newTeam.teamLeaderId.trim().length > 0
    );
  }, [newTeam]);

  const canCreateLeader = useMemo(() => {
    return leaderForm.firstName && leaderForm.lastName && leaderForm.email && leaderForm.password;
  }, [leaderForm]);

  useEffect(() => {
    loadData(1);
  }, []);

  const loadData = async (page) => {
    try {
      setLoading(true);
      const [teamsRes, usersRes] = await Promise.all([
        adminAPI.getTeams({ page, limit: 20 }),
        adminAPI.getAllUsers({ role: 'team-leader', isActive: true, limit: 100 })
      ]);

      setTeams(teamsRes.data.teams || []);
      setPagination(teamsRes.data.pagination || { currentPage: 1, totalPages: 1 });
      setLeaders(usersRes.data.users || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!canCreate) return;
    try {
      setCreating(true);
      await adminAPI.createTeam(newTeam);
      toast.success('Team created');
      setNewTeam({ name: '', description: '', teamLeaderId: '', department: '', location: '' });
      await loadData(pagination.currentPage);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateLeader = async (teamId, leaderId) => {
    try {
      await adminAPI.updateTeam(teamId, { teamLeaderId: leaderId });
      toast.success('Team leader updated');
      await loadData(pagination.currentPage);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update leader');
    }
  };

  const handleToggleActive = async (team) => {
    try {
      await adminAPI.updateTeam(team._id, { isActive: !team.isActive });
      toast.success(`Team ${!team.isActive ? 'activated' : 'deactivated'}`);
      await loadData(pagination.currentPage);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update team status');
    }
  };

  return (
    <div className="space-y-6">
      {postRegisterNotice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-md p-4">
          {postRegisterNotice}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Create Team Leader</h2>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={async (e) => {
          e.preventDefault();
          if (!canCreateLeader || creatingLeader) return;
          try {
            setCreatingLeader(true);
            await usersAPI.createTeamLeader(leaderForm);
            toast.success('Team leader created');
            setLeaderForm({ firstName: '', lastName: '', email: '', password: '', phone: '' });
            setPostRegisterNotice('A verification email has been sent to the new team leader. Ask them to check their inbox and verify before logging in.');
            await loadData(pagination.currentPage);
          } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to create team leader');
          } finally {
            setCreatingLeader(false);
          }
        }}>
          <div>
            <label className="block text-sm font-medium text-gray-700">First Name</label>
            <input className="mt-1 w-full border rounded-md px-3 py-2" value={leaderForm.firstName} onChange={(e) => setLeaderForm({ ...leaderForm, firstName: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Last Name</label>
            <input className="mt-1 w-full border rounded-md px-3 py-2" value={leaderForm.lastName} onChange={(e) => setLeaderForm({ ...leaderForm, lastName: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="mt-1 w-full border rounded-md px-3 py-2" value={leaderForm.email} onChange={(e) => setLeaderForm({ ...leaderForm, email: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input type="password" className="mt-1 w-full border rounded-md px-3 py-2" value={leaderForm.password} onChange={(e) => setLeaderForm({ ...leaderForm, password: e.target.value })} required />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input className="mt-1 w-full border rounded-md px-3 py-2" value={leaderForm.phone} onChange={(e) => setLeaderForm({ ...leaderForm, phone: e.target.value })} />
          </div>
          <div className="md:col-span-2 flex gap-3">
            <button type="submit" disabled={!canCreateLeader || creatingLeader} className={`px-4 py-2 rounded-md text-white ${canCreateLeader && !creatingLeader ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-300 cursor-not-allowed'}`}>
              {creatingLeader ? 'Creating...' : 'Create Team Leader'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Create Team</h2>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleCreateTeam}>
          <div>
            <label className="block text-sm font-medium text-gray-700">Team Name</label>
            <input
              className="mt-1 w-full border rounded-md px-3 py-2"
              value={newTeam.name}
              onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
              placeholder="e.g., Engineering"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Team Leader</label>
            <select
              className="mt-1 w-full border rounded-md px-3 py-2"
              value={newTeam.teamLeaderId}
              onChange={(e) => setNewTeam({ ...newTeam, teamLeaderId: e.target.value })}
              required
            >
              <option value="">Select leader</option>
              {leaders.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.firstName} {u.lastName} ({u.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Department</label>
            <input
              className="mt-1 w-full border rounded-md px-3 py-2"
              value={newTeam.department}
              onChange={(e) => setNewTeam({ ...newTeam, department: e.target.value })}
              placeholder="e.g., Product"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Location</label>
            <input
              className="mt-1 w-full border rounded-md px-3 py-2"
              value={newTeam.location}
              onChange={(e) => setNewTeam({ ...newTeam, location: e.target.value })}
              placeholder="e.g., San Francisco"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              className="mt-1 w-full border rounded-md px-3 py-2"
              rows={3}
              value={newTeam.description}
              onChange={(e) => setNewTeam({ ...newTeam, description: e.target.value })}
              placeholder="What does this team do?"
            />
          </div>
          <div className="md:col-span-2 flex gap-3">
            <button
              type="submit"
              disabled={!canCreate || creating}
              className={`px-4 py-2 rounded-md text-white ${canCreate && !creating ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-300 cursor-not-allowed'}`}
            >
              {creating ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Teams</h2>
          <div className="text-sm text-gray-600">
            Page {pagination.currentPage} / {pagination.totalPages}
          </div>
        </div>

        {loading ? (
          <div className="text-gray-500">Loading...</div>
        ) : teams.length === 0 ? (
          <div className="text-gray-500">No teams yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Leader</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {teams.map((team) => (
                  <tr key={team._id}>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{team.name}</div>
                      <div className="text-xs text-gray-500">{team.description}</div>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <select
                        className="border rounded-md px-2 py-1 text-sm"
                        value={team.teamLeaderId?._id || ''}
                        onChange={(e) => handleUpdateLeader(team._id, e.target.value)}
                      >
                        <option value="">Select leader</option>
                        {leaders.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.firstName} {u.lastName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{team.department || '-'}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{team.location || '-'}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs ${team.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                        {team.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => handleToggleActive(team)}
                        className="px-3 py-1 border rounded-md hover:bg-gray-50"
                      >
                        {team.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

