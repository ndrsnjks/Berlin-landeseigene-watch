const WORKFLOW = "watch.yml";

const PEAKS = {
  "9:50": 1, "10:45": 1, "10:50": 1, "10:55": 1,
  "11:45": 1, "11:50": 1, "11:55": 1, "12:50": 1,
  "13:45": 1, "13:50": 1, "13:55": 1,
  "14:05": 1, "14:10": 1, "14:20": 1, "14:40": 1, "14:45": 1, "14:50": 1, "14:55": 1,
  "15:50": 1, "16:50": 1, "17:50": 1,
};

function setup() {
  const properties = PropertiesService.getScriptProperties();
  properties.setProperty("GH_PAT", "PASTE_YOUR_PAT_HERE");
  properties.setProperty("GITHUB_REPO", "OWNER/REPOSITORY");
  Logger.log("Script properties initialized");
}

function run() {
  const now = new Date();
  const dow = now.getDay();
  if (dow === 0 || dow === 6) return;
  const h = now.getHours();
  const m = now.getMinutes();
  if (h < 7 || h > 17) return;
  const isBase = (m === 0 || m === 30);
  const key = h + ":" + (m < 10 ? "0" + m : m);
  if (!isBase && !PEAKS[key]) return;

  const properties = PropertiesService.getScriptProperties();
  const pat = properties.getProperty("GH_PAT");
  const repo = properties.getProperty("GITHUB_REPO");
  if (!pat || pat === "PASTE_YOUR_PAT_HERE") {
    Logger.log("GH_PAT is not configured");
    return;
  }
  if (!repo || repo === "OWNER/REPOSITORY") {
    Logger.log("GITHUB_REPO is not configured");
    return;
  }

  const resp = UrlFetchApp.fetch(
    "https://api.github.com/repos/" + repo + "/actions/workflows/" + WORKFLOW + "/dispatches",
    {
      method: "post",
      contentType: "application/json",
      headers: {
        Authorization: "Bearer " + pat,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      payload: JSON.stringify({ ref: "main" }),
      muteHttpExceptions: true,
    }
  );
  Logger.log(h + ":" + (m < 10 ? "0" + m : m) + " -> HTTP " + resp.getResponseCode());
}
