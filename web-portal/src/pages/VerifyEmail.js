import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function VerifyEmail() {
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing');
      return;
    }
    (async () => {
      try {
        await api.post('/api/auth/verify-email', { token });
        setStatus('success');
        setMessage('Email verified successfully. You can now log in.');
      } catch (e) {
        setStatus('error');
        setMessage(e.response?.data?.error || 'Verification failed');
      }
    })();
  }, []);

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-lg shadow-sm border border-gray-200">
      <h1 className="text-2xl font-semibold mb-2">Verify Email</h1>
      <p className={`text-sm ${status === 'success' ? 'text-green-700' : status === 'error' ? 'text-red-700' : 'text-gray-700'}`}>{message || 'Verifying your email...'}</p>
    </div>
  );
}


