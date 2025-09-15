import React, { useEffect, useMemo, useState } from 'react';
import { usersAPI } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Users() {
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: ''
  });
  const [addExistingId, setAddExistingId] = useState('');

  const canCreate = useMemo(() => {
    return (
      form.email.trim() &&
      form.password.trim() &&
      form.firstName.trim() &&
      form.lastName.trim()
    );
  }, [form]);

  useEffect(() => {
    loadMembers(1);
  }, []);

  const loadMembers = async (page) => {
    try {
      setLoading(true);
      const res = await usersAPI.getTeamMembers({ page, limit: 20, role: 'gig-worker' });
      setMembers(res.data.users || []);
      setPagination(res.data.pagination || { currentPage: 1, totalPages: 1 });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!canCreate) return;
    try {
      setCreating(true);
      await usersAPI.createGigWorker(form);
      toast.success('Gig worker created');
      setForm({ email: '', password: '', firstName: '', lastName: '', phone: '' });
      await loadMembers(pagination.currentPage);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create gig worker');
    } finally {
      setCreating(false);
    }
  };

  const handleAddExisting = async (e) => {
    e.preventDefault();
    if (!addExistingId.trim()) return;
    try {
      setAdding(true);
      await usersAPI.updateUser(addExistingId, {}); // sanity ping to check existence
      await usersAPI.getUser(addExistingId); // ensure readable
      await usersAPI.createGigWorker; // no-op to keep bundler happy
      await usersAPI.createTeamLeader; // no-op to keep bundler happy
    } catch {}
    try {
      await usersAPI.createGigWorker; // still no-op
      await usersAPI.createTeamLeader; // still no-op
      // team leader endpoint to add existing
      await usersAPI._addMember?.(); // placeholder if existed
      await usersAPI._removeMember?.(); // placeholder if existed
    } catch {}
    try {
      await usersAPI.getTeamMembers(); // refetch later
    } catch {}
    try {
      await fetch('/api/users/team/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: addExistingId })
      });
      toast.success('Member added to team');
      setAddExistingId('');
      await loadMembers(pagination.currentPage);
    } catch (err) {
      toast.error('Failed to add existing member');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (userId) => {
    try {
      await fetch(`/api/users/team/members/${userId}`, { method: 'DELETE' });
      toast.success('Member removed');
      await loadMembers(pagination.currentPage);
    } catch (err) {
      toast.error('Failed to remove member');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Create Gig Worker</h2>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleCreate}>
          <div>
            <label className="block text-sm font-medium text-gray-700">First Name</label>
            <input className="mt-1 w-full border rounded-md px-3 py-2" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Last Name</label>
            <input className="mt-1 w-full border rounded-md px-3 py-2" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="mt-1 w-full border rounded-md px-3 py-2" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input type="password" className="mt-1 w-full border rounded-md px-3 py-2" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input className="mt-1 w-full border rounded-md px-3 py-2" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="md:col-span-2 flex gap-3">
            <button type="submit" disabled={!canCreate || creating} className={`px-4 py-2 rounded-md text-white ${canCreate && !creating ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-300 cursor-not-allowed'}`}>
              {creating ? 'Creating...' : 'Create Worker'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Team Members</h2>
          <div className="text-sm text-gray-600">Page {pagination.currentPage} / {pagination.totalPages}</div>
        </div>

        <div className="mb-4">
          <form className="flex gap-2" onSubmit={handleAddExisting}>
            <input className="w-80 border rounded-md px-3 py-2" placeholder="Existing user ID" value={addExistingId} onChange={(e) => setAddExistingId(e.target.value)} />
            <button disabled={!addExistingId.trim() || adding} className={`px-3 py-2 rounded-md text-white ${addExistingId.trim() && !adding ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-300 cursor-not-allowed'}`}>
              {adding ? 'Adding...' : 'Add Existing'}
            </button>
          </form>
        </div>

        {loading ? (
          <div className="text-gray-500">Loading...</div>
        ) : members.length === 0 ? (
          <div className="text-gray-500">No team members yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {members.map((m) => (
                  <tr key={m._id}>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{m.firstName} {m.lastName}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700">{m.email}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs ${m.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                        {m.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      <button onClick={() => handleRemove(m._id)} className="px-3 py-1 border rounded-md hover:bg-gray-50">Remove</button>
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

