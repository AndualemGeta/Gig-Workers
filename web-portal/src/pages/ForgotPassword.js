import React, { useState } from 'react';
import api from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/auth/request-password-reset', { email });
      setSent(true);
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to request reset');
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-lg shadow-sm border border-gray-200">
      <h1 className="text-2xl font-semibold mb-4">Forgot Password</h1>
      {sent ? (
        <p className="text-green-700">If an account exists, a reset email has been sent.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="mt-1 w-full border rounded-md px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className="px-4 py-2 rounded-md text-white bg-primary-600 hover:bg-primary-700">Request Reset</button>
        </form>
      )}
    </div>
  );
}


