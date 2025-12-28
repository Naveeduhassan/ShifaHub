import React, { useState } from 'react';
import api from '../../utils/axios';
import { Mail } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      const res = await api.post('/auth/forgot', { email });
      setMsg(res.data.msg || 'Email sent');
    } catch (err) {
      setMsg(err.response?.data?.msg || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl">
        <h2 className="text-2xl font-bold mb-2">Forgot Password</h2>
        <p className="text-sm text-slate-500 mb-4">Enter your email to receive a password reset link.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-bold">Email</label>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="pl-10 w-full p-3 border rounded-lg" />
            </div>
          </div>

          {msg && <div className="text-sm text-slate-600">{msg}</div>}

          <button type="submit" disabled={loading} className="w-full bg-slate-900 text-white p-3 rounded-lg font-bold">Send Reset Link</button>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
