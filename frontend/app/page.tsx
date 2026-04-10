'use client';

import { useState } from 'react';
import { Identity } from '@semaphore-protocol/identity';
import LoginForm from '@/components/LoginForm';
import VotingBooth from '@/components/VotingBooth';
import Results from '@/components/Results';

type AppState = 'login' | 'voting' | 'success' | 'results';

export default function Home() {
  const [state, setState] = useState<AppState>('login');
  const [identity, setIdentity] = useState<Identity | null>(null);

  const handleLogin = (voterIdentity: Identity) => {
    setIdentity(voterIdentity);
    setState('voting');
  };

  const handleVoteSuccess = () => {
    setState('success');
  };

  const handleViewResults = () => {
    setState('results');
  };

  return (
    <main className="min-h-screen py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-blue-600 mb-4">
            🔐 Zero-Knowledge Blockchain Voting System
          </h1>
          <p className="text-gray-600">
            Cast your vote anonymously using zero-knowledge proofs
          </p>
        </div>

        {state === 'login' && (
          <div className="space-y-6">
            <LoginForm onLogin={handleLogin} />
            <div className="text-center">
              <button
                onClick={handleViewResults}
                className="text-blue-600 hover:underline"
              >
                View Results
              </button>
            </div>
          </div>
        )}

        {state === 'voting' && identity && (
          <VotingBooth identity={identity} onVoteSuccess={handleVoteSuccess} />
        )}

        {state === 'success' && (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
              <h2 className="text-2xl font-bold text-green-700 mb-2">
                ✅ Vote Cast Successfully!
              </h2>
              <p className="text-green-600">
                Your vote has been recorded on the blockchain anonymously.
              </p>
            </div>
            <Results />
          </div>
        )}

        {state === 'results' && (
          <div className="space-y-6">
            <Results />
            <div className="text-center">
              <button
                onClick={() => setState('login')}
                className="text-blue-600 hover:underline"
              >
                ← Back to Login
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
