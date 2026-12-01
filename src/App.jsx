import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowUpRight, BarChart3, CalendarDays, Clock3, Crown, ExternalLink, MapPin, Medal,
  Monitor, RefreshCw, Signal, SignalZero, Trophy, Users, Wifi, WifiOff
} from "lucide-react";
import { fetchLeaderboard, getPollInterval, isDemoMode } from "./services/googleSheetsApi";
import { formatScore, rankTeams } from "./utils/ranking";

const medalStyles = {
  1: { icon: "🥇", label: "CHAMPION", className: "rank-gold" },
  2: { icon: "🥈", label: "RUNNER UP", className: "rank-silver" },
  3: { icon: "🥉", label: "THIRD PLACE", className: "rank-bronze" }
};

function App() {
  const [data, setData] = useState({ teams: [], members: [], scoreHistory: [], lastUpdated: null });
  const [status, setStatus] = useState(isDemoMode ? "demo" : "connecting");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(async (silent = false) => {
    try {
      if (!silent) setStatus(isDemoMode ? "demo" : "connecting");
      const next = await fetchLeaderboard();
      setData(next);
      setError("");
      setStatus(isDemoMode ? "demo" : "live");
    } catch (err) {
      setError(err?.message || "Koneksi tidak tersedia");
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await refresh(true);
    };
    refresh(false);
    const interval = window.setInterval(run, getPollInterval());
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [refresh, refreshKey]);

  const teams = useMemo(() => rankTeams(data.teams), [data.teams]);
  const location = useLocation();
  const isDisplay = location.pathname === "/display";

  return (
    <div className={isDisplay ? "app display-app" : "app"}>
      <div className="sunset-glow" aria-hidden="true" />
      <Routes>
        <Route path="/" element={
          <LeaderboardPage
            teams={teams} status={status} error={error} loading={loading}
            lastUpdated={data.lastUpdated} onRefresh={() => setRefreshKey((v) => v + 1)}
          />
        } />
        <Route path="/team/:teamId" element={
          <TeamDetailPage teams={teams} members={data.members} history={data.scoreHistory} status={status} />
        } />
        <Route path="/display" element={
          <DisplayPage teams={teams} status={status} lastUpdated={data.lastUpdated} loading={loading} />
        } />
        <Route path="/best-sales" element={<BestSalesPage status={status} lastUpdated={data.lastUpdated} />} />
        <Route path="/game-score" element={<GameScorePage />} />
        <Route path="/invitation" element={<InvitationPage status={status} lastUpdated={data.lastUpdated} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    live: ["LIVE", <Wifi size={13} />, "status-live"],
    demo: ["DEMO MODE", <Signal size={13} />, "status-demo"],
    connecting: ["CONNECTING", <RefreshCw size={13} className="spin" />, "status-connecting"],
    error: ["CONNECTION ERROR", <WifiOff size={13} />, "status-error"]
  };
  const [label, icon, cls] = map[status] || map.connecting;
  return <span className={`status-pill ${cls}`}>{icon}{label}</span>;
}

function Header({ status, lastUpdated, onRefresh, display = false }) {
  const location = useLocation();
  return (
    <header className="site-header">
      <Link to="/" className="brand-lockup" aria-label="Bootcamp 2026 home">
        <img className="brand-logo" src="/mini-logo.png" alt="" />
        <span><strong>BOOTCAMP <b>2026</b></strong><small>TEAM COMPETITION</small></span>
      </Link>
      <div className="header-actions">
        {!display && location.pathname !== "/" && <HomeButton />}
        <StatusPill status={status} />
        {!display && <Link className="display-link invitation-link" to="/invitation"><CalendarDays size={15} /> <span>Invitation</span></Link>}
        {!display && <Link className="display-link best-sales-link" to="/best-sales"><Crown size={15} /> <span>Best Sales</span></Link>}
        {!display && <Link className="display-link" to="/display"><Monitor size={15} /> <span>TV Display</span></Link>}
        {!display && <button className="icon-button" onClick={onRefresh} title="Refresh data"><RefreshCw size={16} /></button>}
      </div>
      <div className="last-updated"><Clock3 size={12} /> Update: {formatTime(lastUpdated)}</div>
    </header>
  );
}

function HomeButton({ display = false }) {
  return <Link to="/" className={`home-game-button${display ? " home-game-button-display" : ""}`} aria-label="Kembali ke home" title="Kembali ke home">
    <Trophy size={19} strokeWidth={2.4} />
  </Link>;
}

function GameScorePage() {
  const target = new Date("2026-12-04T13:00:00+08:00").getTime();
  const [now, setNow] = useState(Date.now());
  const navigate = useNavigate();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (now >= target) navigate("/", { replace: true });
  }, [now, navigate, target]);

  const remaining = Math.max(0, Math.floor((target - now) / 1000));
  const units = [
    ["HARI", Math.floor(remaining / 86400)],
    ["JAM", Math.floor((remaining % 86400) / 3600)],
    ["MENIT", Math.floor((remaining % 3600) / 60)],
    ["DETIK", remaining % 60]
  ];

  if (now >= target) return null;
  return (
    <main className="game-score-coming-soon">
      <div className="coming-soon-card">
        <Trophy className="coming-soon-trophy" size={48} fill="currentColor" />
        <p className="coming-soon-kicker">BOOTCAMP 2026</p>
        <h1>GAMES SCORE</h1>
        <p className="coming-soon-label">COMING SOON</p>
        <div className="coming-soon-countdown" aria-label="Hitung mundur pembukaan leaderboard">
          {units.map(([label, value]) => <div className="coming-soon-unit" key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}
        </div>
        <p className="coming-soon-date">4 DESEMBER 2026 · 13.00 WITA</p>
        <Link className="coming-soon-back" to="/invitation"><ArrowLeft size={16} /> Kembali ke Invitation</Link>
      </div>
    </main>
  );
}

function BestSalesPage({ status, lastUpdated }) {
  const target = new Date("2026-12-04T17:00:00+08:00").getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.floor((target - now) / 1000));
  const units = [
    ["HARI", Math.floor(remaining / 86400)],
    ["JAM", Math.floor((remaining % 86400) / 3600)],
    ["MENIT", Math.floor((remaining % 3600) / 60)],
    ["DETIK", remaining % 60]
  ];

  return (
    <main className="page-shell">
      <Header status={status} lastUpdated={lastUpdated} />
      <section className="best-sales-panel">
        <span className="eyebrow dark-eyebrow"><Crown size={14} /> BOOTCAMP 2026</span>
        <h1>Best Sales</h1>
        <p className="best-sales-announcement">Annouced Soon</p>
        <div className="sales-countdown" aria-label="Hitung mundur menuju pengumuman Best Sales">
          {units.map(([label, value]) => <div className="countdown-unit" key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}
        </div>
        <p className="sales-date">4 Desember 2026 · 17.00 WITA</p>
      </section>
      <Footer />
    </main>
  );
}

function InvitationPage({ status, lastUpdated }) {
  const target = new Date("2026-12-04T10:00:00+08:00").getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.floor((target - now) / 1000));
  const units = [
    ["DAYS", Math.floor(remaining / 86400)],
    ["HOURS", Math.floor((remaining % 86400) / 3600)],
    ["MINUTES", Math.floor((remaining % 3600) / 60)],
    ["SECONDS", remaining % 60]
  ];

  return (
    <main className="invitation-page">
      <Header status={status} lastUpdated={lastUpdated} />
      <div className="invitation-content">
        <img className="invitation-logo" src="/logo_bootcamp.png" alt="Bootcamp 2026" />
        <p className="invitation-kicker">HEY! YOU ARE INVITED TO</p>
        <h1>BALI<br />BOOTCAMP<br /><span>2026</span></h1>

        <section className="invitation-countdown" aria-label="Hitung mundur menuju Bootcamp">
          <h2>COUNTDOWN TO BOOTCAMP</h2>
          <div className="invitation-countdown-grid">
            {units.map(([label, value]) => (
              <div className="invitation-countdown-unit" key={label}>
                <strong>{String(value).padStart(2, "0")}</strong><span>{label}</span>
              </div>
            ))}
          </div>
          <p className="invitation-date"><CalendarDays size={21} /> <span>4 DESEMBER 2026</span></p>
          <p className="invitation-time">10.00 WITA</p>
        </section>

        <section className="invitation-location">
          <MapPin className="invitation-pin" size={46} fill="currentColor" />
          <div className="invitation-location-copy"><span>LOKASI</span><strong>Riak Coffee</strong><p>Pancasari, Buleleng, Bali</p></div>
          <a className="maps-button" href="https://www.google.com/maps/search/?api=1&query=Riak+Coffee+Pancasari+Buleleng+Bali" target="_blank" rel="noreferrer" aria-label="Buka lokasi Riak Coffee di Google Maps">
            <ExternalLink size={31} /><span>Buka di Google Maps</span>
          </a>
        </section>

        <nav className="invitation-shortcuts" aria-label="Menu Bootcamp">
          <Link className="invitation-shortcut games-shortcut" to="/game-score">
            <Trophy className="shortcut-icon" size={43} fill="currentColor" />
            <strong>BOOTCAMP<br />GAMES SCORE</strong><span className="shortcut-arrow"><ArrowUpRight size={25} /></span>
          </Link>
          <Link className="invitation-shortcut sales-shortcut" to="/best-sales">
            <BarChart3 className="shortcut-icon" size={43} />
            <strong>BEST SALES<br />2026</strong><span className="shortcut-arrow"><ArrowUpRight size={25} /></span>
          </Link>
        </nav>
      </div>
      <Footer />
    </main>
  );
}

function formatTime(value) {
  if (!value) return "Belum tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function LeaderboardPage({ teams, status, error, loading, lastUpdated, onRefresh }) {
  const totalMembers = teams.reduce((sum, team) => sum + Number(team.memberCount || 0), 0);
  return (
    <main className="page-shell">
      <Header status={status} lastUpdated={lastUpdated} onRefresh={onRefresh} />
      <section className="hero-panel" aria-label="Bootcamp 2026">
        <div className="hero-copy">
          <span className="eyebrow"><span className="live-dot" /> THE COMPETITION IS ON</span>
          <div className="hero-stats">
            <div><strong>{teams.length.toString().padStart(2, "0")}</strong><span>ACTIVE TEAMS</span></div>
            <div><strong>{totalMembers}</strong><span>PARTICIPANTS</span></div>
          </div>
        </div>
      </section>

      <section className="leaderboard-section">
        <div className="section-heading">
          <div><span className="eyebrow dark-eyebrow">CURRENT STANDINGS</span><h2>Team Ranking</h2></div>
          <span className="sort-note">Highest score first <ArrowUpRight size={14} /></span>
        </div>

        {error && <div className="notice notice-error"><WifiOff size={17} /><span>{error}. Menampilkan data terakhir yang berhasil dimuat.</span></div>}
        {loading && teams.length === 0 ? <LoadingState /> :
          teams.length === 0 ? <EmptyState /> : (
            <>
              <TopThree teams={teams.slice(0, 3)} />
              <div className="team-list">
                <AnimatePresence initial={false}>
                  {teams.slice(3).map((team) => (
                    <TeamRow key={team.id} team={team} />
                  ))}
                </AnimatePresence>
              </div>
            </>
          )
        }
      </section>
      <Footer />
    </main>
  );
}

function TopThree({ teams }) {
  if (!teams.length) return null;
  const ordered = teams.length >= 3 ? [teams[1], teams[0], teams[2]] : teams;
  return (
    <div className={`podium podium-count-${teams.length}`}>
      {ordered.map((team) => <PodiumCard key={team.id} team={team} />)}
    </div>
  );
}

function PodiumCard({ team }) {
  const meta = medalStyles[team.rank];
  return (
    <Link to={`/team/${encodeURIComponent(team.id)}`} className={`podium-card ${meta?.className || ""} podium-rank-${team.rank}`}>
      <div className="podium-medal">{meta?.icon || "🏅"}</div>
      <span className="podium-rank">RANK {team.rank}</span>
      <span className="team-color-dot" style={{ background: team.color }} />
      <h3>{team.name}</h3>
      <div className="podium-score">{formatScore(team.totalScore)} <small>PTS</small></div>
      <div className="podium-members"><Users size={13} /> {team.memberCount} Members</div>
      {team.rank === 1 && <span className="champion-ribbon"><Crown size={12} /> CHAMPION</span>}
    </Link>
  );
}

function TeamRow({ team }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
      <Link to={`/team/${encodeURIComponent(team.id)}`} className="team-row">
        <span className="row-rank">#{team.rank}</span>
        <span className="row-color" style={{ background: team.color }} />
        <span className="row-team-name">{team.name}<small><Users size={12} /> {team.memberCount} members</small></span>
        <strong className="row-score">{formatScore(team.totalScore)} <small>PTS</small></strong>
        <ArrowUpRight className="row-arrow" size={17} />
      </Link>
    </motion.div>
  );
}

function TeamDetailPage({ teams, members, history, status }) {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const team = teams.find((item) => item.id === teamId);
  if (!team) return <main className="page-shell"><div className="detail-wrap"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Kembali</button><EmptyState title="Team tidak ditemukan" /></div></main>;
  const teamMembers = members.filter((member) => member.teamId === team.id);
  const teamHistory = history.filter((item) => item.teamId === team.id).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return (
    <main className="page-shell">
      <Header status={status} />
      <div className="detail-wrap">
        <Link to="/" className="back-button"><ArrowLeft size={16} /> Kembali ke leaderboard</Link>
        <section className="detail-hero" style={{ "--team-color": team.color }}>
          <span className="eyebrow">TEAM PROFILE · RANK #{team.rank}</span>
          <div className="detail-team-mark" />
          <h1>{team.name}</h1>
          <p>Team Leader: {team.leader || "Belum ditentukan"}</p>
          <div className="detail-score">{formatScore(team.totalScore)} <small>PTS</small></div>
          <span className="detail-member-count"><Users size={15} /> {teamMembers.length || team.memberCount} Members</span>
        </section>
        <div className="detail-grid">
          <section className="content-card">
            <div className="card-heading"><h2>Team Members</h2><span>{teamMembers.length}</span></div>
            {teamMembers.length ? <div className="member-grid">{teamMembers.map((member, index) =>
              <div className="member-item" key={member.id}><span>{String(index + 1).padStart(2, "0")}</span>{member.name}</div>
            )}</div> : <p className="muted">Belum ada data anggota.</p>}
          </section>
          <section className="content-card">
            <div className="card-heading"><h2>Score History</h2><span>{teamHistory.length}</span></div>
            {teamHistory.length ? <div className="history-list">{teamHistory.map((item, index) =>
              <div className="history-item" key={`${item.timestamp}-${index}`}>
                <div><strong>{item.activity || "Aktivitas"}</strong><small>{item.description || formatTime(item.timestamp)}</small></div>
                <b className={item.score >= 0 ? "score-positive" : "score-negative"}>{item.score > 0 ? "+" : ""}{formatScore(item.score)}</b>
              </div>
            )}</div> : <p className="muted">Belum ada riwayat score.</p>}
          </section>
        </div>
      </div>
      <Footer />
    </main>
  );
}

function DisplayPage({ teams, status, lastUpdated, loading }) {
  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const fullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  return (
    <main className="display-shell">
      <header className="display-header">
        <div className="brand-lockup"><img className="brand-logo" src="/mini-logo.png" alt="" /><span><strong>BOOTCAMP <b>2026</b></strong><small>LIVE TEAM COMPETITION</small></span></div>
        <HomeButton display />
        <div className="display-center"><span className="live-dot" /> LIVE TEAM LEADERBOARD</div>
        <div className="display-clock">{clock.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}<small>{clock.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}</small></div>
        <button className="icon-button display-fullscreen" onClick={fullscreen} title="Fullscreen"><Monitor size={18} /></button>
      </header>
      <section className="display-title"><span>THE MOMENT OF TRUTH</span><h1>TEAM STANDINGS</h1><p>Compete together. Win together.</p></section>
      {loading && !teams.length ? <LoadingState /> : (
        <div className="display-grid">
          {teams.map((team) => (
            <div className={`display-team ${team.rank <= 3 ? `display-top-${team.rank}` : ""}`} key={team.id}>
              <span className="display-rank">{team.rank <= 3 ? medalStyles[team.rank].icon : `#${team.rank}`}</span>
              <span className="display-team-color" style={{ background: team.color }} />
              <span className="display-team-name">{team.name}<small>{team.memberCount} MEMBERS</small></span>
              <strong>{formatScore(team.totalScore)} <small>PTS</small></strong>
            </div>
          ))}
        </div>
      )}
      <footer className="display-footer">
        <div className="display-footer-meta"><StatusPill status={status} /><span>LAST UPDATE {formatTime(lastUpdated)}</span><span className="footer-brand"><img src="/mini-logo.png" alt="" /> BOOTCAMP 2026</span></div>
        <span className="display-powered-by">Powered By Skala Studio</span>
      </footer>
    </main>
  );
}

function LoadingState() {
  return <div className="loading-state"><div className="loader" /><strong>Menyiapkan leaderboard...</strong><span>Mengambil data team dan score</span></div>;
}
function EmptyState({ title = "Belum ada team yang tersedia" }) {
  return <div className="empty-state"><Medal size={32} /><h3>{title}</h3><p>Pastikan data team sudah tersedia di Google Sheets.</p></div>;
}
function Footer() {
  return <footer className="site-footer"><div className="site-footer-meta"><span className="footer-brand"><img src="/mini-logo.png" alt="" /> BOOTCAMP 2026</span><span>COMPETE TOGETHER. WIN TOGETHER.</span></div><span className="powered-by">Powered By Skala Studio</span></footer>;
}
function NotFound() {
  return <main className="page-shell"><div className="empty-state"><h2>Halaman tidak ditemukan</h2><Link to="/" className="back-button">Kembali ke leaderboard</Link><HomeButton /></div><Footer /></main>;
}

export default App;
