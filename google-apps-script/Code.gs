/**
 * BOOTCAMP 2026 — Google Sheets read-only JSONP API
 *
 * 1. Buat spreadsheet dengan tab TEAMS, MEMBERS, SCORE_HISTORY.
 * 2. Extensions > Apps Script, tempel file ini.
 * 3. Jalankan setupSheets() sekali jika ingin membuat header + data contoh.
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me
 *    Who has access: Anyone
 * 5. Salin URL /exec ke VITE_GOOGLE_SHEETS_API_URL.
 *
 * API hanya menyediakan GET/JSONP. Tidak ada endpoint untuk mengubah data.
 */

const SHEET_NAMES = {
  teams: "TEAMS",
  members: "MEMBERS",
  history: "SCORE_HISTORY"
};

function doGet(e) {
  try {
    const data = getLeaderboardData_();
    const callback = e && e.parameter ? String(e.parameter.callback || "") : "";

    if (callback) {
      // JSONP callback dibatasi agar tidak dapat menyisipkan kode sembarang.
      if (!/^[a-zA-Z_$][0-9a-zA-Z_$.[\]]*$/.test(callback)) {
        return ContentService
          .createTextOutput(JSON.stringify({ success: false, error: "Invalid callback" }))
          .setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService
        .createTextOutput(callback + "(" + JSON.stringify(data) + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    return ContentService
      .createTextOutput(JSON.stringify(data))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    const errorPayload = {
      success: false,
      error: String(err && err.message ? err.message : err),
      lastUpdated: new Date().toISOString(),
      teams: [],
      members: [],
      scoreHistory: []
    };
    return ContentService
      .createTextOutput(JSON.stringify(errorPayload))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getLeaderboardData_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Spreadsheet tidak ditemukan. Pasang script pada Google Sheets yang benar.");

  const teamsRows = readSheet_(ss, SHEET_NAMES.teams);
  const memberRows = readSheet_(ss, SHEET_NAMES.members);
  const historyRows = readSheet_(ss, SHEET_NAMES.history);

  const scoreByTeam = {};
  historyRows.forEach(row => {
    const teamId = clean_(row.Team_ID);
    const score = Number(row.Score);
    if (!teamId) return;
    if (!Number.isFinite(score)) return;
    scoreByTeam[teamId] = (scoreByTeam[teamId] || 0) + score;
  });

  const memberCountByTeam = {};
  const members = memberRows
    .filter(row => clean_(row.Member_ID) || clean_(row.Member_Name))
    .map(row => ({
      memberId: clean_(row.Member_ID),
      teamId: clean_(row.Team_ID),
      memberName: clean_(row.Member_Name),
      role: clean_(row.Peran || row.Role)
    }))
    .filter(row => row.teamId && row.memberName);

  members.forEach(member => {
    memberCountByTeam[member.teamId] = (memberCountByTeam[member.teamId] || 0) + 1;
  });

  const teams = teamsRows
    .filter(row => clean_(row.Team_ID) && clean_(row.Team_Name))
    .map(row => {
      const teamId = clean_(row.Team_ID);
      return {
        teamId: teamId,
        teamName: clean_(row.Team_Name),
        teamColor: normalizeColor_(row.Team_Color),
        teamLeader: clean_(row.Team_Leader),
        totalScore: scoreByTeam[teamId] || 0,
        memberCount: memberCountByTeam[teamId] || 0,
        status: clean_(row.Status) || "Active"
      };
    });

  const scoreHistory = historyRows
    .filter(row => clean_(row.Team_ID))
    .map(row => ({
      timestamp: normalizeDate_(row.Timestamp),
      teamId: clean_(row.Team_ID),
      teamName: clean_(row.Team_Name),
      activity: clean_(row.Activity),
      score: Number(row.Score) || 0,
      description: clean_(row.Description)
    }))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return {
    success: true,
    lastUpdated: new Date().toISOString(),
    teams: teams,
    members: members,
    scoreHistory: scoreHistory
  };
}

function readSheet_(ss, sheetName) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Worksheet "' + sheetName + '" tidak ditemukan.');
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(header => String(header).trim());
  return values.slice(1)
    .filter(row => row.some(cell => cell !== "" && cell !== null))
    .map(row => {
      const item = {};
      headers.forEach((header, index) => {
        if (header) item[header] = row[index];
      });
      return item;
    });
}

function clean_(value) {
  return value === null || value === undefined ? "" : String(value).trim();
}

function normalizeColor_(value) {
  const color = clean_(value);
  return /^#[0-9A-Fa-f]{6}$/.test(color) ? color : "#FF963F";
}

function normalizeDate_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return value.toISOString();
  const text = clean_(value);
  const parsed = new Date(text);
  return text && !isNaN(parsed.getTime()) ? parsed.toISOString() : text;
}

/**
 * Jalankan satu kali dari Apps Script untuk menyiapkan tab, header,
 * dan lima team contoh. Hapus data contoh setelah selesai menguji.
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  createOrResetSheet_(ss, "TEAMS",
    ["Team_ID", "Team_Name", "Team_Color", "Team_Leader", "Total_Score", "Status"],
    [
      ["T001", "The Warriors", "#073B78", "Andi", "", "Active"],
      ["T002", "Sunset Squad", "#FF963F", "Budi", "", "Active"],
      ["T003", "Mountain Force", "#9565B6", "Citra", "", "Active"],
      ["T004", "Ocean Runners", "#124F5A", "Dewa", "", "Active"],
      ["T005", "Golden Eagles", "#C99A20", "Eka", "", "Active"]
    ]);
  createOrResetSheet_(ss, "MEMBERS",
    ["Member_ID", "Team_ID", "Member_Name", "Peran"],
    makeDemoMembers_());
  createOrResetSheet_(ss, "SCORE_HISTORY",
    ["Timestamp", "Team_ID", "Team_Name", "Activity", "Score", "Description"],
    [
      [new Date(), "T001", "The Warriors", "Challenge 1", 1250, "Demo score"],
      [new Date(), "T002", "Sunset Squad", "Challenge 1", 1100, "Demo score"],
      [new Date(), "T003", "Mountain Force", "Challenge 1", 950, "Demo score"],
      [new Date(), "T004", "Ocean Runners", "Challenge 1", 800, "Demo score"],
      [new Date(), "T005", "Golden Eagles", "Challenge 1", 650, "Demo score"]
    ]);
  SpreadsheetApp.flush();
}

function createOrResetSheet_(ss, name, headers, rows) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setBackground("#073B78")
    .setFontColor("#FFFFFF");
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);
}

function makeDemoMembers_() {
  const names = ["Andi", "Budi", "Citra", "Dewa", "Eka", "Fajar", "Gita", "Hana", "Indra", "Joko"];
  const rows = [];
  for (let t = 1; t <= 5; t++) {
    names.forEach((name, i) => {
      rows.push(["M" + String(t).padStart(3, "0") + String(i + 1).padStart(2, "0"),
        "T" + String(t).padStart(3, "0"), name + " " + t, i === 0 ? "Korti" : "Anggota"]);
    });
  }
  return rows;
}
