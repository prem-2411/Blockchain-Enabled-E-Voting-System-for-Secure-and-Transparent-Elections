'use client';

import { useState } from 'react';
import { Identity } from '@semaphore-protocol/identity';
import { config } from '@/lib/config';
import { createIdentity } from '@/lib/semaphore';

interface LoginFormProps {
  onLogin: (identity: Identity) => void;
}

export default function LoginForm({ onLogin }: LoginFormProps) {
  const [voterId, setVoterId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!config.registeredVoterIds.includes(voterId)) {
      setError('Invalid Voter ID. Please use a registered ID.');
      return;
    }

    const identity = createIdentity(voterId);
    onLogin(identity);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-8 max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-6">Voter Login</h2>

      <form onSubmit={handleSubmit}>
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Voter ID
          </label>
          <input
            type="text"
            value={voterId}
            onChange={(e) => setVoterId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="e.g., student_001"
            required
          />
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            🔒 Your identity is generated locally and never transmitted. Only a
            zero-knowledge proof is sent to verify your vote.
          </p>
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          Generate Identity & Continue
        </button>
      </form>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-600 mb-2 font-semibold">
          Registered Voter IDs:
        </p>
        <div className="flex flex-wrap gap-2">
          {config.registeredVoterIds.map((id) => (
            <code
              key={id}
              className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs"
            >
              {id}
            </code>
          ))}
        </div>
      </div>
    </div>
  );
}
