'use client';

import { useState, useEffect } from 'react';
import { Identity } from '@semaphore-protocol/identity';
import axios from 'axios';
import { config } from '@/lib/config';
import { createIdentity, generateVoteProof } from '@/lib/semaphore';

interface VotingBoothProps {
  identity: Identity;
  onVoteSuccess: () => void;
}

export default function VotingBooth({ identity, onVoteSuccess }: VotingBoothProps) {
  const [candidates, setCandidates] = useState<string[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  // Contract address is fetched at runtime from the relayer so it works in Docker
  // without needing to bake it into the frontend image at build time.
  const [contractAddress, setContractAddress] = useState(config.contractAddress);

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    if (!contractAddress) {
      fetchContractAddress();
    }
  }, [contractAddress]);

  const fetchCandidates = async () => {
    try {
      const response = await axios.get(`${config.relayerUrl}/results`);
      setCandidates(response.data.candidates);
    } catch (err) {
      setError('Failed to fetch candidates');
    }
  };

  const fetchContractAddress = async () => {
    try {
      const response = await axios.get(`${config.relayerUrl}/config`);
      setContractAddress(response.data.contractAddress);
    } catch (err) {
      setError('Failed to fetch contract configuration from relayer');
    }
  };

  const handleVote = async () => {
    if (selectedCandidate === null) {
      setError('Please select a candidate');
      return;
    }
    if (!contractAddress) {
      setError('Contract address not yet loaded. Please wait and try again.');
      return;
    }

    setLoading(true);
    setGenerating(true);
    setError('');
    setMessage('');

    try {
      const groupMembers = config.registeredVoterIds.map((id) => {
        const voterIdentity = createIdentity(id);
        return voterIdentity.commitment;
      });

      setMessage('Generating zero-knowledge proof...');

      const proofData = await generateVoteProof(
        identity,
        groupMembers,
        selectedCandidate,
        contractAddress
      );

      setGenerating(false);
      setMessage('Submitting vote to blockchain...');

      const response = await axios.post(`${config.relayerUrl}/vote`, proofData);

      if (response.data.success) {
        setMessage(`Vote submitted! Transaction: ${response.data.txHash}`);
        setTimeout(() => {
          onVoteSuccess();
        }, 2000);
      } else {
        setError(response.data.error || 'Failed to submit vote');
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || 'Failed to cast vote');
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-8">
      <h2 className="text-2xl font-bold mb-6">Cast Your Vote</h2>

      {candidates.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Loading candidates...</p>
        </div>
      ) : (
        <div className="space-y-4 mb-6">
          {candidates.map((candidate, index) => (
            <div
              key={index}
              onClick={() => !loading && setSelectedCandidate(index)}
              className={`p-4 border-2 rounded-lg cursor-pointer transition ${
                selectedCandidate === index
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-300 hover:border-blue-400'
              } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center">
                <input
                  type="radio"
                  checked={selectedCandidate === index}
                  onChange={() => setSelectedCandidate(index)}
                  className="mr-3"
                  disabled={loading}
                />
                <span className="text-lg font-medium">{candidate}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {generating && (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-700 mr-3"></div>
            <p className="text-yellow-800">{message}</p>
          </div>
        </div>
      )}

      {message && !generating && !error && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      <button
        onClick={handleVote}
        disabled={loading || selectedCandidate === null || !contractAddress}
        className={`w-full py-3 px-4 rounded-lg font-semibold transition ${
          loading || selectedCandidate === null || !contractAddress
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {loading ? 'Processing...' : 'Cast Vote'}
      </button>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600">
          🔐 Your vote is completely anonymous. The zero-knowledge proof
          confirms you&apos;re a registered voter without revealing your identity.
        </p>
      </div>
    </div>
  );
}
