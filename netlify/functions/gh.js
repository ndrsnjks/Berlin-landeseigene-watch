const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ROUTES = [
  { path: /^\/contents\/[^/]+$/, methods: ["GET", "PUT"] },
  { path: /^\/actions\/runs$/, methods: ["GET"] },
];

exports.handler = async (event) => {
  const pass = process.env.ADMIN_PASS;
  const given = event.headers["x-admin-pass"] || event.headers["X-Admin-Pass"] || "";
  if (!pass || given !== pass) {
    return {
      statusCode: 401,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "unauthorized" }),
    };
  }

  const repo = process.env.GITHUB_REPO || "";
  const token = process.env.GITHUB_PAT;
  if (!REPO_PATTERN.test(repo)) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "GITHUB_REPO must be set to owner/repository" }),
    };
  }
  if (!token) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "GITHUB_PAT is not set" }),
    };
  }

  const rawUrl = new URL(event.rawUrl);
  const pathParam = rawUrl.searchParams.get("path") || "/";
  if (!pathParam.startsWith("/") || pathParam.startsWith("//")) {
    return { statusCode: 400, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "bad path" }) };
  }

  let target;
  try {
    target = new URL(`https://api.github.com/repos/${repo}${pathParam}`);
  } catch {
    return { statusCode: 400, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "bad path" }) };
  }

  const prefix = `/repos/${repo}`;
  const relativePath = target.pathname.startsWith(`${prefix}/`) ? target.pathname.slice(prefix.length) : "";
  const route = ROUTES.find((candidate) => candidate.path.test(relativePath));
  if (!route || !route.methods.includes(event.httpMethod)) {
    return { statusCode: 403, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "path not allowed" }) };
  }

  let body;
  if (event.body && !["GET", "HEAD"].includes(event.httpMethod)) {
    body = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  }

  const resp = await fetch(`https://api.github.com${target.pathname}${target.search}`, {
    method: event.httpMethod,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "wohnung-watch-admin",
    },
    body,
  });

  const text = await resp.text();
  return {
    statusCode: resp.status,
    headers: { "Content-Type": "application/json" },
    body: text,
  };
};
