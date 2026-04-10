'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { config } from '@/lib/config';

interface ResultsData {
  candidates: string[];
  votes: number[];
}

export default function Results() {
  const [results, setResults] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
    const interval = setInterval(fetchResults, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${config.relayerUrl}/results`);
      setResults(response.data);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch results:', err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8">
        <p className="text-center text-red-600">Failed to load results</p>
      </div>
    );
  }

  const totalVotes = results.votes.reduce((a, b) => a + b, 0);
  const maxVotes = Math.max(...results.votes, 1);

  return (
    <div className="bg-white rounded-lg shadow-md p-8">
      <h2 className="text-2xl font-bold mb-6">Election Results</h2>

      <div className="mb-6">
        <p className="text-gray-600">
          Total Votes Cast: <span className="font-bold text-2xl text-blue-600">{totalVotes}</span>
        </p>
      </div>

      <div className="space-y-6">
        {results.candidates.map((candidate, index) => {
          const voteCount = results.votes[index];
          const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0;
          const barWidth = totalVotes > 0 ? (voteCount / maxVotes) * 100 : 0;

          return (
            <div key={index} className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold">{candidate}</h3>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-600">{voteCount}</p>
                  <p className="text-sm text-gray-500">{percentage.toFixed(1)}%</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                <div
                  className="bg-blue-600 h-4 rounded-full transition-all duration-500"
                  style={{ width: `${barWidth}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          🔄 Results update automatically every 5 seconds
        </p>
      </div>
    </div>
  );
}
