const API_URL = import.meta.env.VITE_GOOGLE_SHEETS_API_URL?.trim();
const POLL_INTERVAL = Math.max(3000, Number(import.meta.env.VITE_POLL_INTERVAL_MS || 5000));

export const isDemoMode = !API_URL;

function jsonpRequest(url, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const callbackName = `__bootcamp_jsonp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const timer = window.setTimeout(() => finish(new Error("Request timeout")), timeoutMs);

    function cleanup() {
      window.clearTimeout(timer);
      delete window[callbackName];
      script.remove();
    }
    function finish(error, data) {
      cleanup();
      if (error) reject(error);
      else resolve(data);
    }

    window[callbackName] = (data) => finish(null, data);
    script.onerror = () => finish(new Error("Gagal memuat Google Sheets API"));
    const separator = url.includes("?") ? "&" : "?";
    script.src = `${url}${separator}callback=${callbackName}&_=${Date.now()}`;
    document.body.appendChild(script);
  });
}

export async function fetchLeaderboard() {
  if (!API_URL) return getDemoData();

  const payload = await jsonpRequest(API_URL);
  if (!payload || payload.success !== true || !Array.isArray(payload.teams)) {
    throw new Error(payload?.error || "Format response API tidak valid");
  }

  return {
    teams: payload.teams.map((team) => ({
      id: String(team.teamId ?? team.Team_ID ?? ""),
      name: String(team.teamName ?? team.Team_Name ?? ""),
      color: safeColor(team.teamColor ?? team.Team_Color),
      leader: String(team.teamLeader ?? team.Team_Leader ?? ""),
      totalScore: Number(team.totalScore ?? team.Total_Score ?? 0),
      status: String(team.status ?? team.Status ?? "Active"),
      memberCount: Number(team.memberCount ?? 0)
    })),
    members: (payload.members || []).map((member) => ({
      id: String(member.memberId ?? ""),
      teamId: String(member.teamId ?? ""),
      name: String(member.memberName ?? ""),
      role: String(member.role ?? member.Peran ?? member.Role ?? "")
    })),
    scoreHistory: (payload.scoreHistory || []).map((item) => ({
      timestamp: item.timestamp || "",
      teamId: String(item.teamId ?? ""),
      teamName: String(item.teamName ?? ""),
      activity: String(item.activity ?? ""),
      score: Number(item.score ?? 0),
      description: String(item.description ?? "")
    })),
    lastUpdated: payload.lastUpdated || new Date().toISOString()
  };
}

function safeColor(color) {
  const value = String(color || "#FF963F");
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#FF963F";
}

export function getPollInterval() {
  return POLL_INTERVAL;
}

export function getDemoData() {
  const teamSeed = [
    ["T001", "The Warriors", "#073B78", "Andi", 1250],
    ["T002", "Sunset Squad", "#FF963F", "Budi", 1100],
    ["T003", "Mountain Force", "#9565B6", "Citra", 950],
    ["T004", "Ocean Runners", "#124F5A", "Dewa", 800],
    ["T005", "Golden Eagles", "#C99A20", "Eka", 650]
  ];
  const teams = teamSeed.map(([id, name, color, leader, totalScore]) => ({
    id, name, color, leader, totalScore, status: "Active", memberCount: 10
  }));
  const members = teams.flatMap((team) =>
    Array.from({ length: 10 }, (_, i) => ({
      id: `${team.id}-M${String(i + 1).padStart(2, "0")}`,
      teamId: team.id,
      name: `${["Andi", "Budi", "Citra", "Dewa", "Eka", "Fajar", "Gita", "Hana", "Indra", "Joko"][i]} ${team.name.split(" ")[0]}`,
      role: i === 0 ? "Korti" : "Anggota"
    }))
  );
  const scoreHistory = teams.flatMap((team, index) => [{
    timestamp: new Date(Date.now() - index * 60000).toISOString(),
    teamId: team.id,
    teamName: team.name,
    activity: "Demo Challenge",
    score: team.totalScore,
    description: "Data contoh untuk pratinjau"
  }]);
  return { teams, members, scoreHistory, lastUpdated: new Date().toISOString() };
}
