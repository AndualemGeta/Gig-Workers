import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function ResetPassword() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token');
    if (t) setToken(t);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('');
    if (password !== confirm) {
      setStatus('Passwords do not match');
      return;
    }
    try {
      await api.post('/api/auth/reset-password', { token, newPassword: password });
      setStatus('Password reset successful. You can now log in.');
    } catch (e) {
      setStatus(e.response?.data?.error || 'Password reset failed');
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-lg shadow-sm border border-gray-200">
      <h1 className="text-2xl font-semibold mb-4">Reset Password</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">New Password</label>
          <input type="password" className="mt-1 w-full border rounded-md px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
          <input type="password" className="mt-1 w-full border rounded-md px-3 py-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        {status && <p className={`text-sm ${status.includes('successful') ? 'text-green-700' : 'text-red-700'}`}>{status}</p>}
        <button className="px-4 py-2 rounded-md text-white bg-primary-600 hover:bg-primary-700">Reset Password</button>
      </form>
    </div>
  );
}


