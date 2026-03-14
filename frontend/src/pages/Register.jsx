import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Register() {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(formData.name, formData.email, formData.password, 'Victim');
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-brand-50 relative overflow-hidden">
      {/* Decorative blurs */}
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-brand-200/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" />
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-brand-100/50 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '2s' }} />

      <div className="w-full max-w-md space-y-8 bg-white/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl shadow-brand-200/40 border border-white z-10 animate-fade-in-up">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold tracking-tight text-brand-300">Create an account</h2>
          <p className="mt-2 text-center text-sm text-brand-300/70 font-medium">Join LifeSignal Response System</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && <div className="text-red-500 text-sm text-center bg-red-50 border border-red-100 p-3 rounded-xl font-bold">{error}</div>}
          <div className="space-y-4 rounded-md shadow-sm">
            <input
              type="text"
              required
              className="relative block w-full rounded-xl border-0 py-3 text-brand-300 ring-1 ring-inset ring-brand-200/50 placeholder:text-brand-300/50 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-brand-300 sm:text-sm sm:leading-6 px-4 bg-white/50 focus:bg-white transition-all shadow-sm"
              placeholder="Full Name"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
            />
            <input
              type="email"
              required
              className="relative block w-full rounded-xl border-0 py-3 text-brand-300 ring-1 ring-inset ring-brand-200/50 placeholder:text-brand-300/50 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-brand-300 sm:text-sm sm:leading-6 px-4 bg-white/50 focus:bg-white transition-all shadow-sm"
              placeholder="Email address"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
            />
            <input
              type="password"
              required
              className="relative block w-full rounded-xl border-0 py-3 text-brand-300 ring-1 ring-inset ring-brand-200/50 placeholder:text-brand-300/50 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-brand-300 sm:text-sm sm:leading-6 px-4 bg-white/50 focus:bg-white transition-all shadow-sm"
              placeholder="Password"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
            />

          </div>
          <div>
            <button type="submit" className="group relative flex w-full justify-center rounded-xl bg-gradient-to-r from-brand-300 to-brand-200 px-4 py-3.5 text-sm font-bold text-white hover:from-brand-200 hover:to-brand-200 transition-all shadow-lg shadow-brand-200/50 hover:shadow-brand-300/50 hover:-translate-y-0.5">
              Register
            </button>
          </div>
          <div className="text-center text-sm font-medium text-brand-300/80">
            Already have an account? <Link to="/login" className="font-bold text-brand-300 hover:text-brand-200 transition-colors">Log in here</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
