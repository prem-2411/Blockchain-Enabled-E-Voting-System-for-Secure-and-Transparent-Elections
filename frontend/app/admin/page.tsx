'use client';

import { useState } from 'react';
import AdminSetup from '@/components/AdminSetup';

export default function AdminPage() {
  const [adminSecret, setAdminSecret] = useState('');
  const [authenticated, setAuthenticated] = useState(false);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminSecret) {
      setAuthenticated(true);
    }
  };

  return (
    <main className="min-h-screen py-12 px-4 bg-gray-100">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-purple-600 mb-4">
            🔧 Admin Panel
          </h1>
          <p className="text-gray-600">Setup and manage the election</p>
        </div>

        {!authenticated ? (
          <div className="bg-white rounded-lg shadow-md p-8 max-w-md mx-auto">
            <h2 className="text-xl font-semibold mb-4">Admin Authentication</h2>
            <form onSubmit={handleAuth}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Secret
                </label>
                <input
                  type="password"
                  value={adminSecret}
                  onChange={(e) => setAdminSecret(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter admin secret"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition"
              >
                Authenticate
              </button>
            </form>
          </div>
        ) : (
          <AdminSetup adminSecret={adminSecret} />
        )}
      </div>
    </main>
  );
}
