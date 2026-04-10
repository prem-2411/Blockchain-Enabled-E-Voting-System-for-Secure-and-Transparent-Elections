'use client';

import { useState, useEffect } from 'react';
import { createIdentity } from '@/lib/semaphore';
import { config } from '@/lib/config';
import axios from 'axios';

interface AdminSetupProps {
  adminSecret: string;
}

export default function AdminSetup({ adminSecret }: AdminSetupProps) {
  const [commitments, setCommitments] = useState<{ id: string; commitment: string }[]>([]);
  const [merkleRoot, setMerkleRoot] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const computed = config.registeredVoterIds.map((id) => {
      const identity = createIdentity(id);
      return {
        id,
        commitment: '0x' + identity.commitment.toString(16),
      };
    });
    setCommitments(computed);
  }, []);

  const handleSetup = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const commitmentHashes = commitments.map((c) => c.commitment);

      const response = await axios.post(
        `${config.relayerUrl}/admin/setup`,
        { commitments: commitmentHashes },
        {
          headers: {
            'X-Admin-Secret': adminSecret,
          },
        }
      );

      setMerkleRoot(response.data.merkleRoot);
      setMessage(
        `Election setup complete! Merkle root: ${response.data.merkleRoot}\nTransaction: ${response.data.txHash}`
      );
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || 'Failed to setup election');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-8">
      <h2 className="text-2xl font-bold mb-6">Election Setup</h2>

      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Registered Voters</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Voter ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Identity Commitment
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {commitments.map((item, index) => (
                <tr key={index}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {item.id}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500 font-mono break-all">
                    {item.commitment}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {message && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700 whitespace-pre-line">{message}</p>
        </div>
      )}

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {merkleRoot && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800 font-semibold mb-1">Merkle Root:</p>
          <p className="text-blue-900 font-mono text-xs break-all">{merkleRoot}</p>
        </div>
      )}

      <button
        onClick={handleSetup}
        disabled={loading || !!merkleRoot}
        className={`w-full py-3 px-4 rounded-lg font-semibold transition ${
          loading || merkleRoot
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-purple-600 hover:bg-purple-700 text-white'
        }`}
      >
        {loading ? 'Setting up...' : merkleRoot ? 'Already Setup' : 'Setup Election'}
      </button>

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-sm text-yellow-800">
          ⚠️ This will register all voter commitments on the blockchain. Only do this once before the election starts.
        </p>
      </div>
    </div>
  );
}
