import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard')
      .then((data) => { if (active) setEntries(data.leaderboard); })
      .catch(() => { if (active) setError('Unable to load leaderboard'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {loading && <p role="status">Loading leaderboard...</p>}
      {!loading && error && <p role="alert">{error}</p>}
      {!loading && !error && entries.length === 0 && <p>No leaderboard rankings available.</p>}
      {!loading && !error && entries.map((entry) => <p key={entry.rank}>{entry.teamName}: {entry.totalPoints}</p>)}
    </CapabilityCard>
  );
}
