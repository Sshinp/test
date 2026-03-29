import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Trophy, Users, DollarSign } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { state, setMyTeam, acceptInvitation, declineInvitation } = useGame();
  const [selectedTeam, setSelectedTeam] = useState<string>('');

  const myTeam = state.myTeamId ? state.teams[state.myTeamId] : null;

  if (!myTeam) {
    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <h2 className="text-2xl md:text-3xl font-bold mb-4 md:mb-6">Welcome to CS2 Simulator</h2>
        <div className="bg-[#1b1e25] p-4 md:p-8 rounded-2xl border border-slate-800">
          <h3 className="text-lg md:text-xl font-semibold mb-4 text-white">Choose your team to start</h3>
          <div className="flex flex-col sm:flex-row gap-4">
            <select 
              className="flex-1 bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:outline-none focus:border-blue-500"
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
            >
              <option value="">Select a team...</option>
              {Object.values(state.teams).map(team => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
            <button 
              onClick={() => selectedTeam && setMyTeam(selectedTeam)}
              disabled={!selectedTeam}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl font-medium transition-colors w-full sm:w-auto"
            >
              Select Team
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6 md:space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white">{myTeam.name}</h2>
          <p className="text-slate-400 mt-1">VRS Points: {myTeam.vrsPoints}</p>
        </div>
        <div className="w-full md:w-auto bg-[#1b1e25] px-6 py-4 rounded-2xl border border-slate-800 flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
            <DollarSign size={24} />
          </div>
          <div>
            <div className="text-sm text-slate-400">Budget</div>
            <div className="text-xl font-bold font-mono text-white">${myTeam.budget.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {state.invitations.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 md:p-6">
          <h3 className="text-amber-400 font-semibold mb-4 flex items-center gap-2">
            <Trophy size={20} /> Pending Invitations
          </h3>
          <div className="space-y-4">
            {state.invitations.map(inv => {
              const tournament = state.tournaments[inv.tournamentId];
              if (!tournament) return null;
              return (
                <div key={inv.tournamentId} className="bg-slate-900/50 p-4 rounded-xl border border-amber-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <div className="font-medium text-lg text-slate-100">{tournament.name}</div>
                    <div className="text-sm text-slate-400">Starts: {new Date(tournament.startDate).toLocaleDateString()}</div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button 
                      onClick={() => acceptInvitation(inv.tournamentId)}
                      className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      Accept
                    </button>
                    <button 
                      onClick={() => declineInvitation(inv.tournamentId)}
                      className="flex-1 sm:flex-none bg-slate-800 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#1b1e25] rounded-2xl border border-slate-800 overflow-hidden">
            <div className="px-4 md:px-6 py-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-semibold flex items-center gap-2 text-white">
                <Users size={20} className="text-slate-400" /> Active Roster
              </h3>
            </div>
            <div className="divide-y divide-slate-800">
              {myTeam.players.map(playerId => {
                const player = state.players[playerId];
                if (!player) return null;
                return (
                  <div key={player.id} className="p-4 md:px-6 flex items-center justify-between hover:bg-slate-800/50 transition-colors">
                    <div>
                      <div className="font-medium text-base md:text-lg text-white">{player.nickname}</div>
                      <div className="text-xs md:text-sm text-slate-400">{player.realName} • {player.role}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs md:text-sm text-slate-400">Rating 2.0</div>
                      <div className={`font-mono font-bold ${player.stats.rating >= 1.1 ? 'text-emerald-400' : player.stats.rating >= 1.0 ? 'text-slate-200' : 'text-red-400'}`}>
                        {player.stats.rating.toFixed(2)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[#1b1e25] rounded-2xl border border-slate-800 p-4 md:p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white">
              <Trophy size={20} className="text-slate-400" /> Upcoming Matches
            </h3>
            <div className="text-slate-400 text-sm text-center py-8">
              No upcoming matches scheduled.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
