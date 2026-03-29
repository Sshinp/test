
import React, { useState, useEffect } from 'react';
import { Team, Player, Tournament, Match, PlayerStats, NewsItem, Message, Trophy as TrophyType, Sponsor } from './types';
import { initializeGame, generateTournament, generateId, simulateMatch, autoSimulateTournament } from './utils';
import { Trophy, Users, ShoppingCart, BarChart3, Home, CalendarClock, Play, Briefcase, Share2, Newspaper, Mail, Menu, X, ChevronLeft, ChevronRight, Target } from 'lucide-react';
import { COUNTRIES } from './constants';

// Components
import Dashboard from './components/Dashboard';
import Roster from './components/Roster';
import Market from './components/Market';
import Rankings from './components/Rankings';
import TournamentView from './components/Tournaments';
import Sponsors from './components/Sponsors';
import TeamDetail from './components/TeamDetail';
import PlayerDetail from './components/PlayerDetail';
import News from './components/News';
import Messages from './components/Messages';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'setup' | 'playing'>('setup');
  const [userTeamName, setUserTeamName] = useState('');
  const [userCountry, setUserCountry] = useState('Ukraine');
  const [gameDate, setGameDate] = useState(new Date("2024-01-01"));
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'roster' | 'market' | 'rankings' | 'tournaments' | 'sponsors' | 'news' | 'messages'>('dashboard');
  const [history, setHistory] = useState<Match[]>([]);
  
  const [viewingTeamId, setViewingTeamId] = useState<string | null>(null);
  const [viewingPlayerId, setViewingPlayerId] = useState<string | null>(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const handleStartGame = () => {
    if (!userTeamName.trim()) { alert("Please enter a team name!"); return; }
    const { teams: initialTeams, players: initialPlayers } = initializeGame(userTeamName, userCountry);
    setTeams(initialTeams);
    setPlayers(initialPlayers);
    setGameState('playing');
  };

  const userTeam = teams.find(t => t.isUserTeam);
  const unreadMessages = messages.filter(m => !m.isRead).length;

  const sortedTeamsForRank = [...teams].sort((a,b) => b.points - a.points);
  const userRank = userTeam ? sortedTeamsForRank.findIndex(t => t.id === userTeam.id) + 1 : 999;

  const updatePlayerStats = (matchStats: Record<string, PlayerStats>) => {
    setPlayers(prev => prev.map(p => {
      const ms = matchStats[p.id];
      if (!ms) return p;
      const newKills = p.stats.kills + ms.kills;
      const newDeaths = p.stats.deaths + ms.deaths;
      const newMaps = p.mapsPlayed + 1;
      const totalRating = (p.avgRating * p.mapsPlayed) + ms.rating;
      const newAvgRating = Number((totalRating / newMaps).toFixed(2));
      return {
        ...p,
        mapsPlayed: newMaps,
        avgRating: newAvgRating,
        stats: { ...ms, kills: newKills, deaths: newDeaths, rating: newAvgRating }
      };
    }));
  };

  const handleSign = (player: Player, salary: number, bonus: number, months: number) => {
    if (!userTeam) return;
    const upfrontCost = (player.teamId ? player.buyout : 0) + bonus;
    if (userTeam.balance < upfrontCost) {
      alert("Insufficient funds for signing!");
      return;
    }
    setTeams(prev => prev.map(t => {
      if (t.id === userTeam.id) return { ...t, balance: t.balance - upfrontCost, players: [...t.players, player.id] };
      if (player.teamId && t.id === player.teamId) return { ...t, balance: t.balance + player.buyout, players: t.players.filter(pid => pid !== player.id) };
      return t;
    }));
    setPlayers(prev => prev.map(p => p.id === player.id ? { ...p, teamId: userTeam.id, salary, contractMonths: months, isBenched: true, teamHistory: [...p.teamHistory, { teamId: userTeam.id, teamName: userTeam.name, startDate: gameDate.toISOString() }] } : p));
    setNews(prev => [...prev, { id: generateId(), date: gameDate.toISOString().split('T')[0], type: 'transfer', title: 'Transfer News', content: `${player.nickName} has joined ${userTeam.name}!` }]);
    alert(`${player.nickName} signed successfully!`);
  };

  const handleAcceptInvite = (messageId: string) => {
      const msg = messages.find(m => m.id === messageId);
      if (!msg || !msg.tournamentId || !userTeam) return;
      setTournaments(prev => prev.map(t => {
          if (t.id === msg.tournamentId) {
              const stage0 = t.stages[0];
              const updatedParticipants = Array.from(new Set([...stage0.participants, userTeam.id]));
              const updatedGlobalParticipants = Array.from(new Set([...t.participants, userTeam.id]));
              return { 
                ...t, 
                participants: updatedGlobalParticipants,
                stages: t.stages.map((s, i) => i === 0 ? { ...s, participants: updatedParticipants } : s) 
              };
          }
          return t;
      }));
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, actionTaken: true, isRead: true } : m));
      alert("Accepted! Check Tournaments tab.");
  };

  const skipDay = () => {
    const nextDay = new Date(gameDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setGameDate(nextDay);
    const dateStr = nextDay.toISOString().split('T')[0];

    tournaments.forEach(t => {
        if (t.status === 'upcoming' && !t.userInvited) {
            const start = new Date(t.startDate);
            const diff = (start.getTime() - nextDay.getTime()) / (1000 * 3600 * 24);
            if (diff <= 7 && diff > 0) {
                setMessages(prev => [...prev, { id: generateId(), date: dateStr, type: 'invite', isRead: false, title: `Invite: ${t.name}`, content: `You are invited to ${t.name}.`, tournamentId: t.id }]);
                setTournaments(pts => pts.map(pt => pt.id === t.id ? { ...pt, userInvited: true } : pt));
            }
        }
    });

    setTournaments(prev => {
      let finishedThisDay: Tournament[] = [];
      const updated = prev.map(t => {
        if (t.status === 'finished') return t;
        if (new Date(t.endDate) < nextDay) {
          const finished = autoSimulateTournament(t, teams, players);
          finishedThisDay.push(finished);
          return finished;
        }
        return t;
      });
      if (finishedThisDay.length > 0) {
        finishedThisDay.forEach(t => {
          if (t.mvpId) setPlayers(ps => ps.map(p => p.id === t.mvpId ? { ...p, mvpAwards: p.mvpAwards + 1 } : p));
          setNews(prevNews => [...prevNews, { id: generateId(), date: dateStr, title: "Tournament Results", content: `${teams.find(tm=>tm.id===t.winnerId)?.name || 'Unknown Team'} won ${t.name}!`, type: 'tournament' }]);
        });
      }
      return updated;
    });

    if (nextDay.getDate() % 15 === 0) {
      const newT = generateTournament(nextDay, teams);
      if (newT) setTournaments(prev => [...prev, newT]);
    }
  };

  if (gameState === 'setup') {
      return (
          <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 w-full max-sm:rounded-2xl rounded-3xl p-8 space-y-6 shadow-2xl max-w-sm">
                  <h1 className="text-4xl font-bold text-blue-400 font-rajdhani text-center tracking-tighter">CS:PRO SIM</h1>
                  <div className="space-y-4">
                      <input type="text" placeholder="Team Name..." value={userTeamName} onChange={e => setUserTeamName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500" />
                      <select value={userCountry} onChange={e => setUserCountry(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white outline-none">
                          {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <button onClick={handleStartGame} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg uppercase tracking-wider transition-all active:scale-95">Start Career</button>
                  </div>
              </div>
          </div>
      );
  }

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)}></div>}

      <aside className={`fixed inset-y-0 left-0 z-50 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}>
        <div className="p-6 font-bold text-2xl text-blue-400 font-rajdhani flex justify-between items-center">
          {!isSidebarCollapsed && <span>CS:SIM</span>}
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-slate-400"><X/></button>
        </div>
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          <NavItem icon={<Home size={20}/>} label="Dashboard" active={currentTab === 'dashboard'} onClick={() => { setCurrentTab('dashboard'); setIsSidebarOpen(false); }} />
          <NavItem icon={<Users size={20}/>} label="Roster" active={currentTab === 'roster'} onClick={() => { setCurrentTab('roster'); setIsSidebarOpen(false); }} />
          <NavItem icon={<Trophy size={20}/>} label="Tournaments" active={currentTab === 'tournaments'} onClick={() => { setCurrentTab('tournaments'); setIsSidebarOpen(false); }} />
          <NavItem icon={<ShoppingCart size={20}/>} label="Market" active={currentTab === 'market'} onClick={() => { setCurrentTab('market'); setIsSidebarOpen(false); }} />
          <NavItem icon={<Briefcase size={20}/>} label="Sponsors" active={currentTab === 'sponsors'} onClick={() => { setCurrentTab('sponsors'); setIsSidebarOpen(false); }} />
          <NavItem icon={<BarChart3 size={20}/>} label="Rankings" active={currentTab === 'rankings'} onClick={() => { setCurrentTab('rankings'); setIsSidebarOpen(false); }} />
          <NavItem icon={<Newspaper size={20}/>} label="News" active={currentTab === 'news'} onClick={() => { setCurrentTab('news'); setIsSidebarOpen(false); }} />
          <NavItem icon={<Mail size={20}/>} label={`Inbox ${unreadMessages > 0 ? `(${unreadMessages})` : ''}`} active={currentTab === 'messages'} onClick={() => { setCurrentTab('messages'); setIsSidebarOpen(false); }} />
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={skipDay} className="w-full bg-blue-600 py-3 rounded-xl font-bold text-white flex justify-center items-center gap-2"><Play size={16}/> NEXT DAY</button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="lg:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0">
          <button onClick={() => setIsSidebarOpen(true)} className="text-slate-300 p-2"><Menu size={24}/></button>
          <div className="text-xl font-bold text-blue-400 font-rajdhani">CS:SIM</div>
          <div className="text-green-400 font-bold text-sm">${userTeam?.balance.toLocaleString() || 0}</div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-[#0b0e14]">
          <div className="max-w-6xl mx-auto pb-20 lg:pb-0">
            {currentTab === 'dashboard' && userTeam && <Dashboard userTeam={userTeam} players={players} history={history} tournaments={tournaments} gameDate={gameDate} skipDay={skipDay} goToTournament={() => setCurrentTab('tournaments')} teams={teams}/>}
            {currentTab === 'roster' && userTeam && <Roster userTeam={userTeam} players={players} setPlayers={setPlayers} setTeams={setTeams} />}
            {currentTab === 'tournaments' && <TournamentView tournaments={tournaments} setTournaments={setTournaments} teams={teams} setTeams={setTeams} players={players} setPlayers={setPlayers} updatePlayerStats={updatePlayerStats} setHistory={setHistory} gameDate={gameDate} onTeamClick={setViewingTeamId}/>}
            {currentTab === 'market' && userTeam && <Market userTeam={userTeam} players={players} onSign={handleSign} teamRank={userRank} />}
            {currentTab === 'sponsors' && userTeam && <Sponsors userTeam={userTeam} setTeams={setTeams} currentRank={userRank} />}
            {currentTab === 'rankings' && <Rankings teams={teams} players={players} onTeamClick={setViewingTeamId} onPlayerClick={setViewingPlayerId}/>}
            {currentTab === 'news' && <News news={news}/>}
            {currentTab === 'messages' && <Messages messages={messages} onAccept={handleAcceptInvite} onDecline={(id) => setMessages(ms => ms.map(m => m.id === id ? {...m, isRead: true, actionTaken: true} : m))} />}
          </div>
        </main>
      </div>

      {viewingTeamId && <TeamDetail teamId={viewingTeamId} teams={teams} players={players} history={history} onClose={() => setViewingTeamId(null)} userTeamId={userTeam?.id || ''} onBuyPlayer={(p) => { setViewingTeamId(null); setViewingPlayerId(p.id); setCurrentTab('market'); }} />}
      {viewingPlayerId && <PlayerDetail player={players.find(p=>p.id===viewingPlayerId)!} onClose={() => setViewingPlayerId(null)} getTeamName={(id) => teams.find(t=>t.id===id)?.name || 'FA'} />}
    </div>
  );
};

const NavItem: React.FC<{ icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }> = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${active ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
    <span>{icon}</span><span className="font-medium whitespace-nowrap">{label}</span>
  </button>
);

export default App;
