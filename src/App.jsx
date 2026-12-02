import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft, ArrowUpRight, BarChart3, CalendarDays, Check, ClipboardList, Clock3, Crown, ExternalLink, Home, MapPin, Maximize, Medal, Minimize, Music2,
  Monitor, RefreshCw, Shuffle, Signal, SignalZero, Trophy, Users, Volume2, Wifi, WifiOff, X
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
  const [musicOn, setMusicOn] = useState(false);
  const [invitationOpened, setInvitationOpened] = useState(false);
  const audioRef = useRef(null);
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
  const showMusicToggle = location.pathname !== "/invitation" || invitationOpened;
  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
      return;
    }
    try {
      await audio.play();
      setMusicOn(true);
    } catch {
      setMusicOn(false);
    }
  };
  const openInvitation = () => {
    if (!musicOn) void toggleMusic();
    setInvitationOpened(true);
  };

  return (
    <div className={isDisplay ? "app display-app" : "app"}>
      <div className="sunset-glow" aria-hidden="true" />
      <audio ref={audioRef} src="/Bootcamp%20Song.mp3" loop preload="none" />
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
          <DisplayPage teams={teams} members={data.members} status={status} lastUpdated={data.lastUpdated} loading={loading} />
        } />
        <Route path="/acak-nama" element={<RandomNamesPage members={data.members} status={status} lastUpdated={data.lastUpdated} loading={loading} />} />
        <Route path="/best-sales" element={<BestSalesPage />} />
        <Route path="/best-sales-list" element={<BestSalesListPage status={status} lastUpdated={data.lastUpdated} />} />
        <Route path="/best-sales-preview" element={<BestSalesListPage status={status} lastUpdated={data.lastUpdated} preview />} />
        <Route path="/game-score" element={<GameScorePage />} />
        <Route path="/invitation" element={<InvitationPage invitationOpened={invitationOpened} onOpenInvitation={openInvitation} />} />
        <Route path="/do-and-donts" element={<DoAndDontsPage status={status} lastUpdated={data.lastUpdated} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {showMusicToggle && <button className={`global-music-toggle${musicOn ? " is-playing" : ""}`} type="button" onClick={toggleMusic} aria-pressed={musicOn} aria-label={musicOn ? "Matikan lagu" : "Putar lagu"}>
        {musicOn ? <Volume2 size={17} /> : <Music2 size={17} />}
        <span>{musicOn ? "MATIKAN LAGU" : "PUTAR LAGU"}</span>
      </button>}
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

function Header({ status, lastUpdated, onRefresh, display = false, invitationOnly = false, showFullscreen = false, isFullscreen = false, onToggleFullscreen }) {
  const location = useLocation();
  const brandContent = <>
    <img className="brand-logo" src="/mini-logo.png" alt="" />
    <span><strong>BOOTCAMP <b>2026</b></strong><small>TEAM COMPETITION</small></span>
  </>;
  return (
    <header className="site-header">
      {invitationOnly ? <span className="brand-lockup" aria-label="Bootcamp 2026">{brandContent}</span> : <Link to="/" className="brand-lockup" aria-label="Bootcamp 2026 home">{brandContent}</Link>}
      <div className="header-actions">
        {!display && !invitationOnly && location.pathname !== "/" && <HomeButton />}
        <StatusPill status={status} />
        {!display && <Link className="display-link invitation-link" to="/invitation"><Home size={15} /> <span>Invitation</span></Link>}
        {showFullscreen && <button className="icon-button random-fullscreen-button" onClick={onToggleFullscreen} title={isFullscreen ? "Keluar fullscreen" : "Masuk fullscreen"} aria-label={isFullscreen ? "Keluar fullscreen" : "Masuk fullscreen"}>{isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}</button>}
        {!display && !invitationOnly && <Link className="display-link best-sales-link" to="/best-sales"><Crown size={15} /> <span>Best Sales</span></Link>}
        {!display && !invitationOnly && <Link className="display-link" to="/display"><Monitor size={15} /> <span>TV Display</span></Link>}
        {!display && !invitationOnly && <button className="icon-button" onClick={onRefresh} title="Refresh data"><RefreshCw size={16} /></button>}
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

function BestSalesPage() {
  const target = new Date("2026-12-04T17:00:00+08:00").getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.floor((target - now) / 1000));
  const navigate = useNavigate();
  useEffect(() => {
    if (now >= target) navigate("/best-sales-list", { replace: true });
  }, [now, navigate, target]);
  const units = [
    ["HARI", Math.floor(remaining / 86400)],
    ["JAM", Math.floor((remaining % 86400) / 3600)],
    ["MENIT", Math.floor((remaining % 3600) / 60)],
    ["DETIK", remaining % 60]
  ];

  if (now >= target) return null;

  return (
    <main className="page-shell">
      <section className="best-sales-panel">
        <span className="eyebrow dark-eyebrow"><Crown size={14} /> BOOTCAMP 2026</span>
        <h1>Best Sales</h1>
        <p className="best-sales-announcement">Annouced Soon</p>
        <div className="sales-countdown" aria-label="Hitung mundur menuju pengumuman Best Sales">
          {units.map(([label, value]) => <div className="countdown-unit" key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}
        </div>
        <p className="sales-date">4 Desember 2026 · 17.00 WITA</p>
        <Link className="best-sales-return" to="/invitation"><ArrowLeft size={16} /> Kembali ke Invitation</Link>
      </section>
      <Footer />
    </main>
  );
}

const bestSalesRegions = [
  {
    name: "Regional Bali 1",
    accent: "regional-gold",
    sales: [
      ["Branch A", "KADEK ADITYA PRADIPTA YASA", "Branch Denpasar"],
      ["Branch B", "I KOMANG ERIK SASTRAWAN", "Branch Badung Nusa Dua"],
      ["Branch C", "ARQHI SUHADA HARYO WICAKSONO", "Branch Badung Ungasan"]
    ]
  },
  {
    name: "Regional Bali 2",
    accent: "regional-coral",
    sales: [
      ["Branch A", "DESAK AYU AGUNG INDIRA DEWI", "Branch Gianyar"],
      ["Branch B", "I DEWA GEDE AGUNG CAHYA DHARMA KUSUMA", "Branch Klungkung Semarapura"],
      ["Branch C", "I KADEK AGUS PINDIARTHO WIDNYANA", "Branch Karangasem Amlapura"]
    ]
  },
  {
    name: "Regional Bali 3",
    accent: "regional-violet",
    sales: [
      ["Branch B", "NI KADEK ANA YUNITA SETIA DEWI", "Branch Tabanan Nyitdah"],
      ["Branch C", "MUFIDAH EKA ALVA NADYA", "Branch Buleleng Pancasari"]
    ]
  }
];

function BestSalesListPage({ status, lastUpdated, preview = false }) {
  const target = new Date("2026-12-04T17:00:00+08:00").getTime();
  const [now, setNow] = useState(Date.now());
  const navigate = useNavigate();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!preview && now < target) navigate("/best-sales", { replace: true });
  }, [now, navigate, preview, target]);

  if (!preview && now < target) return null;
  return (
    <main className={`page-shell best-sales-results-page${preview ? " best-sales-preview-page" : ""}`}>
      <Header status={status} lastUpdated={lastUpdated} invitationOnly />
      {preview && <p className="sales-preview-notice">PREVIEW · Tampilan ini hanya untuk pengecekan</p>}
      <section className="sales-results-hero">
        <div className="sales-hero-glow" aria-hidden="true" />
        <span className="sales-results-kicker"><Crown size={15} fill="currentColor" /> BOOTCAMP 2026 · RECOGNITION</span>
        <h1>BEST <span>SALES</span></h1>
        <p>Merayakan pencapaian dan semangat para sales terbaik Bali.</p>
        <div className="sales-results-date"><CalendarDays size={15} /> 4 DESEMBER 2026</div>
      </section>
      <section className="sales-regions" aria-label="Daftar Best Sales per regional">
        {bestSalesRegions.map((region, index) => (
          <article className={`sales-region-card ${region.accent}`} key={region.name}>
            <header className="sales-region-heading">
              <span className="sales-region-number">0{index + 1}</span>
              <div><span>REGIONAL</span><h2>{region.name}</h2></div>
              <Crown className="sales-region-crown" size={25} />
            </header>
            <div className="sales-winners">
              {region.sales.map(([branch, name, location]) => (
                <div className="sales-winner" key={branch}>
                  <span className="sales-winner-medal" aria-hidden="true">★</span>
                  <span className="sales-winner-branch">{branch}</span>
                  <strong>{name}</strong>
                  <small className="sales-winner-location">{location}</small>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
      <Footer />
    </main>
  );
}

function InvitationPage({ invitationOpened, onOpenInvitation }) {
  const reduceMotion = useReducedMotion();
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
  const reveal = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.65, delay: reduceMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] }
  });
  return (
    <main className="invitation-page">
      <AnimatePresence>
        {!invitationOpened && <motion.section
          className="invitation-open-screen"
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.04, y: reduceMotion ? 0 : -14 }}
          transition={{ duration: reduceMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Buka undangan Bootcamp 2026"
        >
          <motion.img className="invitation-open-logo" src="/logo_bootcamp.png" alt="Logo Bootcamp 2026" initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, filter: reduceMotion ? "blur(0px)" : "blur(18px)", scale: reduceMotion ? 1 : 0.84, y: reduceMotion ? 0 : -30 }} transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : 0.12 }} />
          <span className="invitation-open-kicker">YOU ARE INVITED TO</span>
          <motion.button className="invitation-open-button" type="button" onClick={onOpenInvitation} whileHover={reduceMotion ? undefined : { scale: 1.04, y: -2 }} whileTap={reduceMotion ? undefined : { scale: 0.97 }}>
            <span>Open Invitation</span>
          </motion.button>
          <span className="invitation-open-hint">Tekan untuk membuka undangan</span>
        </motion.section>}
      </AnimatePresence>
      <AnimatePresence>
      {invitationOpened && <motion.div
        key="invitation-content"
        className="invitation-content"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 22, scale: reduceMotion ? 1 : 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.img className="invitation-logo" src="/logo_bootcamp.png" alt="Bootcamp 2026" {...reveal(0)} />
        <motion.p className="invitation-kicker" {...reveal(0.1)}>HEY! YOU ARE INVITED TO</motion.p>
        <motion.h1 {...reveal(0.18)}>BALI<br />BOOTCAMP<br /><span>2026</span></motion.h1>

        <motion.section className="invitation-countdown" aria-label="Hitung mundur menuju Bootcamp" {...reveal(0.28)}>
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
        </motion.section>

        <motion.div className="invitation-info-row" {...reveal(0.38)}>
          <section className="invitation-location">
            <MapPin className="invitation-pin" size={46} fill="currentColor" />
            <div className="invitation-location-copy"><span>LOKASI</span><strong>Riak Coffee</strong><p>Pancasari, Buleleng, Bali</p></div>
            <a className="maps-button" href="https://www.google.com/maps/search/?api=1&query=Riak+Coffee+Pancasari+Buleleng+Bali" target="_blank" rel="noreferrer" aria-label="Buka lokasi Riak Coffee di Google Maps">
              <ExternalLink size={31} /><span>Buka di Google Maps</span>
            </a>
          </section>
          <Link className="invitation-shortcut announcement-shortcut" to="/do-and-donts">
            <ClipboardList className="shortcut-icon" size={39} />
            <strong>DO'S &<br />DON'TS</strong><span className="shortcut-arrow"><ArrowUpRight size={23} /></span>
          </Link>
        </motion.div>

        <motion.nav className="invitation-shortcuts" aria-label="Menu Bootcamp" {...reveal(0.48)}>
          <Link className="invitation-shortcut games-shortcut" to="/game-score">
            <Trophy className="shortcut-icon" size={43} fill="currentColor" />
            <strong>BOOTCAMP<br />GAMES SCORE</strong><span className="shortcut-arrow"><ArrowUpRight size={25} /></span>
          </Link>
          <Link className="invitation-shortcut sales-shortcut" to="/best-sales">
            <BarChart3 className="shortcut-icon" size={43} />
            <strong>BEST SALES<br />2026</strong><span className="shortcut-arrow"><ArrowUpRight size={25} /></span>
          </Link>
        </motion.nav>
      </motion.div>}
      </AnimatePresence>
      {invitationOpened && <Footer />}
    </main>
  );
}

function formatTime(value) {
  if (!value) return "Belum tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const bootcampDos = [
  ["Datang tepat waktu.", "Open Gate pukul 10.00 WITA dan Close Gate pukul 11.00 WITA. Jangan sampai terlambat!"],
  ["Membawa baju cadangan", "untuk menjaga kenyamanan selama kegiatan."],
  ["Menggunakan pakaian dan alas kaki yang nyaman", "sesuai aktivitas bootcamp."],
  ["Membawa perlengkapan pribadi", "seperti handuk, perlengkapan mandi, obat pribadi, dan kebutuhan lainnya."],
  ["Menjaga kebersihan dan kerapian", "area kegiatan selama acara berlangsung."],
  ["Aktif berpartisipasi", "dalam setiap sesi, games, diskusi, dan aktivitas kelompok."],
  ["Menjaga kekompakan dan solidaritas", "dengan seluruh peserta."],
  ["Mengikuti arahan panitia", "dan memperhatikan setiap informasi yang disampaikan."],
  ["Membawa semangat positif", "energi, dan antusiasme selama bootcamp."]
];

const bootcampDonts = [
  ["Dilarang pulang sebelum acara selesai", "tanpa izin dari panitia."],
  ["Jangan datang melewati waktu Close Gate", "pukul 11.00 WITA."],
  ["Jangan meninggalkan area kegiatan", "tanpa sepengetahuan panitia."],
  ["Jangan mengganggu atau merusak", "fasilitas yang tersedia."],
  ["Jangan membuang sampah sembarangan.", ""],
  ["Jangan bersikap individualis", "atau mengabaikan kerja sama tim."],
  ["Jangan melakukan tindakan yang membahayakan", "diri sendiri maupun peserta lain."],
  ["Jangan membawa atau mengonsumsi", "barang terlarang selama kegiatan."],
  ["Jangan mengabaikan instruksi, jadwal, dan peraturan", "yang telah ditetapkan panitia."]
];

function DoAndDontsPage({ status, lastUpdated }) {
  return (
    <main className="page-shell do-and-donts-page">
      <Header status={status} lastUpdated={lastUpdated} invitationOnly />
      <section className="guidelines-hero">
        <span>BOOTCAMP 2026 · PENGUMUMAN</span>
        <h1>Do’s <i>&</i> Don’ts</h1>
        <p>Panduan singkat agar kegiatan bootcamp berjalan aman, nyaman, dan seru untuk semua.</p>
      </section>
      <section className="guidelines-grid" aria-label="Pengumuman Do’s dan Don’ts">
        <article className="guidelines-card guidelines-do">
          <header><span className="guidelines-icon"><Check size={20} /></span><div><span>YANG PERLU DILAKUKAN</span><h2>DO’S</h2></div><b>09</b></header>
          <ol>{bootcampDos.map(([lead, detail], index) => <li key={lead}><span>{String(index + 1).padStart(2, "0")}</span><p><strong>{lead}</strong> {detail}</p></li>)}</ol>
        </article>
        <article className="guidelines-card guidelines-dont">
          <header><span className="guidelines-icon"><X size={20} /></span><div><span>YANG HARUS DIHINDARI</span><h2>DON’TS</h2></div><b>09</b></header>
          <ol>{bootcampDonts.map(([lead, detail], index) => <li key={lead}><span>{String(index + 1).padStart(2, "0")}</span><p><strong>{lead}</strong> {detail}</p></li>)}</ol>
        </article>
      </section>
      <Footer />
    </main>
  );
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
              <div className="member-item" key={member.id}><span>{String(index + 1).padStart(2, "0")}</span><strong>{member.name}</strong>{member.role && <small className={`member-role${member.role.trim().toLowerCase() === "korti" ? " member-role-korti" : ""}`}>{member.role.trim().toLowerCase() === "korti" ? "KORTI" : member.role}</small>}</div>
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

function pickRandomMembers(pool, count) {
  const shuffled = [...pool];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, Math.min(Number(count), shuffled.length));
}

function normalizeDrawName(name) {
  return String(name || "").normalize("NFC").trim().replace(/\s+/g, " ").toUpperCase();
}

const excludedRandomNames = new Set([
  "KADEK INDRA KUSUMA HARTA",
  "MAS ADHI DWI SAPUTRA",
  "BIMA DARMAWANGSA DIPAYANA",
  "DEWA NYOMAN INDRADHARMA",
  "I DEWA GEDE AGUNG KURNIAWAN",
  "MADE SURYA SEPTIAWAN",
  "I KADEK ANDI PRANATA",
  "PANDE PUTU WAHYU PRAMANDA",
  "I MADE SUYANA",
  "IRSAT MARUF",
  "MOCHAMMAD IQBAL PAMUNGKAS",
  "IRSYADUL IBAD",
  "RADEN DIAR ARIEF DEWANGGA",
  "KOMANG HERMA WANDA",
  "KOMANG WAHYU DEWANTARA",
  "PUTU RAKA MAHENDRA",
  "RISMAWAN",
  "I KADEK BAGUS SUKMA WIBAWA",
  "I GEDE IKA IRAWAN",
  "I GEDE AGUS DANA ISWARA",
  "I MADE ARI DWI KURNIAWAN",
  "JEREMIA REINER RUMUAT",
  "M DWI ARYASA ENDYANA",
  "I PUTU EKA SUPUTRA"
].map(normalizeDrawName));

function RandomNamesPage({ members, status, lastUpdated, loading }) {
  const storageKey = "bootcamp2026-random-name-drawn-members";
  const animationTimers = useRef({ roll: null, finish: null, fireworks: null });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const eligibleMembers = useMemo(() => members
    .filter((member) => member.name?.trim() && !excludedRandomNames.has(normalizeDrawName(member.name)))
    .map((member) => ({ ...member, drawKey: String(member.id || `${member.teamId}:${member.name.trim().toLowerCase()}`) })), [members]);
  const [drawCount, setDrawCount] = useState(1);
  const [drawnKeys, setDrawnKeys] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [latestDraw, setLatestDraw] = useState([]);
  const [rollingNames, setRollingNames] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showFireworks, setShowFireworks] = useState(false);
  const [drawError, setDrawError] = useState("");
  const drawnSet = useMemo(() => new Set(drawnKeys), [drawnKeys]);
  const remainingMembers = useMemo(() => eligibleMembers.filter((member) => !drawnSet.has(member.drawKey)), [eligibleMembers, drawnSet]);

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(drawnKeys));
    } catch {
      // Keep the draw usable if browser storage is unavailable.
    }
  }, [drawnKeys]);

  useEffect(() => () => {
    window.clearInterval(animationTimers.current.roll);
    window.clearTimeout(animationTimers.current.finish);
    window.clearTimeout(animationTimers.current.fireworks);
  }, []);

  const drawNames = () => {
    if (!remainingMembers.length || isDrawing) return;
    const count = Math.min(Number(drawCount), remainingMembers.length);
    const finishDrawing = () => {
      window.clearInterval(animationTimers.current.roll);
      const selected = pickRandomMembers(remainingMembers, count);
      setLatestDraw(selected);
      setRollingNames([]);
      setDrawnKeys((previous) => [...new Set([...previous, ...selected.map((member) => member.drawKey)])]);
      setDrawError(selected.length < Number(drawCount) ? `Tersisa ${selected.length} nama, jadi semua nama yang tersedia ditampilkan.` : "");
      setIsDrawing(false);
      setShowFireworks(true);
      animationTimers.current.fireworks = window.setTimeout(() => setShowFireworks(false), 4600);
    };

    setLatestDraw([]);
    setDrawError("");
    setIsDrawing(true);
    setRollingNames(pickRandomMembers(remainingMembers, count));
    animationTimers.current.roll = window.setInterval(() => {
      setRollingNames(pickRandomMembers(remainingMembers, count));
    }, 85);
    animationTimers.current.finish = window.setTimeout(finishDrawing, 10000);
  };

  const resetDraw = () => {
    setDrawnKeys([]);
    setLatestDraw([]);
    setDrawError("");
  };

  return (
    <main className="page-shell random-names-page">
      {showFireworks && <div className="random-fireworks" aria-hidden="true">
        {[0, 1, 2].map((burst) => <div className="random-firework-burst" key={burst}>
          {Array.from({ length: 18 }, (_, index) => {
            const angle = (Math.PI * 2 * index) / 18;
            const radius = 65 + ((index * 19 + burst * 13) % 70);
            const colors = ["#ffcf55", "#ff6688", "#65d6ff", "#a888ff", "#69e6a6"];
            return <i key={`${burst}-${index}`} style={{ "--spark-x": `${Math.cos(angle) * radius}px`, "--spark-y": `${Math.sin(angle) * radius}px`, "--spark-color": colors[(index + burst) % colors.length], "--spark-delay": `${(index % 5) * 35}ms` }} />;
          })}
        </div>)}
      </div>}
      <Header status={status} lastUpdated={lastUpdated} invitationOnly showFullscreen isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />
      <section className="random-names-hero">
        <span className="random-names-kicker"><Shuffle size={15} /> BOOTCAMP 2026 · NAME DRAW</span>
        <h1>Undian Doorprize</h1>
      </section>
      <section className="random-names-panel">
        <div className="random-names-controls">
          <label htmlFor="random-name-count">Jumlah nama</label>
          <select id="random-name-count" value={drawCount} onChange={(event) => setDrawCount(Number(event.target.value))} disabled={isDrawing}>
            {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} nama</option>)}
          </select>
          <button className={`random-draw-button${isDrawing ? " is-drawing" : ""}`} onClick={drawNames} disabled={loading || isDrawing || remainingMembers.length === 0} aria-busy={isDrawing}>
            <Shuffle size={16} /> {isDrawing ? "Mengacak nama..." : remainingMembers.length ? "Acak Nama" : "Semua Nama Sudah Keluar"}
          </button>
          <button className="random-reset-button" onClick={resetDraw} disabled={isDrawing || !drawnKeys.length}>
            <RefreshCw size={15} /> Reset
          </button>
        </div>
        <div className="random-names-progress"><Users size={16} /><span><strong>{remainingMembers.length}</strong> dari {eligibleMembers.length} nama belum terpilih</span></div>
        {drawError && <p className="random-draw-note" role="status">{drawError}</p>}
        {loading && !eligibleMembers.length ? <LoadingState /> : isDrawing || latestDraw.length ? (
          <div className="random-draw-results" aria-live="polite">
            <h2>{isDrawing ? "Sedang Mengacak Nama..." : "Nama Terpilih"}</h2>
            <div className={isDrawing ? "random-draw-list is-rolling" : "random-draw-list"}>
              {(isDrawing ? rollingNames : latestDraw).map((member, index) => <div className="random-draw-name" key={`${member.drawKey}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><strong>{member.name}</strong>{member.role?.trim().toLowerCase() === "korti" && <small>KORTI</small>}</div>)}
            </div>
          </div>
        ) : <p className="random-empty-state">Pilih jumlah nama, lalu tekan Acak Nama untuk memulai.</p>}
      </section>
      <Footer />
    </main>
  );
}

function DisplayPage({ teams, members, status, lastUpdated, loading }) {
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
            <Link to={`/team/${encodeURIComponent(team.id)}`} className={`display-team ${team.rank <= 3 ? `display-top-${team.rank}` : ""}`} key={team.id} aria-label={`Lihat anggota ${team.name}`}>
              <span className="display-rank">{team.rank <= 3 ? medalStyles[team.rank].icon : `#${team.rank}`}</span>
              <span className="display-team-color" style={{ background: team.color }} />
              <span className="display-team-name">{team.name}<small>{members.filter((member) => member.teamId === team.id).length || team.memberCount} MEMBERS · KLIK UNTUK DETAIL</small></span>
              <strong>{formatScore(team.totalScore)} <small>PTS</small></strong>
            </Link>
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
