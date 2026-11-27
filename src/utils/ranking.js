export function rankTeams(teams) {
  const sorted = [...teams]
    .filter((team) => String(team.status ?? "Active").toLowerCase() === "active")
    .sort((a, b) => {
      const scoreDiff = Number(b.totalScore || 0) - Number(a.totalScore || 0);
      return scoreDiff || String(a.name).localeCompare(String(b.name), "id");
    });

  let previousScore = null;
  let currentRank = 0;

  return sorted.map((team, index) => {
    const score = Number(team.totalScore || 0);
    if (previousScore === null || score !== previousScore) currentRank = index + 1;
    previousScore = score;
    return { ...team, rank: currentRank };
  });
}

export function formatScore(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value || 0));
}
