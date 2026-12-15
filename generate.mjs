// Renders the github-readme-stats card to a local SVG using the project's own
// code, run with your PAT so PRIVATE commits are counted. No external host.
//
// This mirrors what github-readme-stats' own api/index.js does, minus the
// Express request/response plumbing. See:
//   node_modules/github-readme-stats/api/index.js
//
// The token is read from PAT_1 (the project's retryer scans for PAT_<n>).
import { writeFileSync } from "node:fs";
import { fetchStats } from "github-readme-stats/src/fetchers/stats.js";
import { calculateRank } from "github-readme-stats/src/calculateRank.js";

const USERNAME = "JWriter20";
const TOKEN = process.env.PAT_1;

if (!TOKEN) {
  console.error("Missing PAT_1 env var (your GitHub token).");
  process.exit(1);
}

// github-readme-stats' fetcher reads only `totalCommitContributions` (public).
// It DROPS `restrictedContributionsCount` (your private commits). We fetch that
// number ourselves with the same token and add it to the card's commit total.
// Fetch the numbers the card's own fetcher can't see with a public token:
//   - restrictedContributionsCount: your PRIVATE commits (last 12 months)
//   - followers: not stored on the stats object by fetchStats, so we read it
//     here to feed the rank accurately (rather than defaulting it to 0).
async function fetchExtraStats() {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `{ user(login:"${USERNAME}"){
        contributionsCollection{ restrictedContributionsCount }
        followers { totalCount }
      } }`,
    }),
  });
  const json = await res.json();
  if (json.errors) {
    throw new Error(`GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  const u = json.data.user;
  return {
    restricted: u.contributionsCollection.restrictedContributionsCount,
    followers: u.followers.totalCount,
  };
}

// Orgs I own, as a floor. Discovery below finds new ones, but only when the
// token can list org memberships (classic PAT needs read:org; a fine-grained
// PAT may see none), so these are always counted too.
const KNOWN_ORGS = ["CamouBrowser", "CaptchaKraken", "JobHarvest"];

// Discover every org I own/administer instead of relying on a fixed list. A
// renamed org (CamoufoxCloud -> CamouBrowser) used to crash every run, which
// froze the card at a stale star count.
async function fetchOwnedOrgs() {
  const orgs = [];
  let after = null;
  do {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `bearer ${TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `query($after: String) {
          viewer {
            organizations(first: 100, after: $after) {
              nodes { login viewerCanAdminister }
              pageInfo { hasNextPage endCursor }
            }
          }
        }`,
        variables: { after },
      }),
    });
    const json = await res.json();
    if (json.errors || !json.data?.viewer) {
      console.warn(`warning: could not list orgs, using KNOWN_ORGS: ${JSON.stringify(json.errors)}`);
      break;
    }
    const page = json.data.viewer.organizations;
    for (const org of page.nodes) {
      if (org.viewerCanAdminister) orgs.push(org.login);
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  // Case-insensitive union with the known list.
  const seen = new Set(orgs.map((o) => o.toLowerCase()));
  for (const o of KNOWN_ORGS) if (!seen.has(o.toLowerCase())) orgs.push(o);
  return orgs;
}

// Sum stargazers across every repo in each org (forks included, matching how
// fetchStats counts my personal repos). Private repos are only visible if the
// token has access to the org.
async function fetchOrgStars(org) {
  let stars = 0;
  let after = null;
  do {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `bearer ${TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `query($org: String!, $after: String) {
          organization(login: $org) {
            repositories(first: 100, after: $after) {
              nodes { stargazerCount }
              pageInfo { hasNextPage endCursor }
            }
          }
        }`,
        variables: { org, after },
      }),
    });
    const json = await res.json();
    if (json.errors || !json.data?.organization) {
      // A renamed or deleted org must not take the whole card down with it.
      console.warn(`warning: skipping org ${org}: ${JSON.stringify(json.errors)}`);
      return 0;
    }
    const repos = json.data.organization.repositories;
    for (const r of repos.nodes) stars += r.stargazerCount;
    after = repos.pageInfo.hasNextPage ? repos.pageInfo.endCursor : null;
  } while (after);
  return stars;
}

// include_all_commits MUST be false here:
//   false -> GraphQL totalCommitContributions, which counts contributions over
//            the last-12-months window.
//   true  -> REST commit-search, which is all-time but PUBLIC-ONLY.
const includeAllCommits = false;

const stats = await fetchStats(
  USERNAME,
  includeAllCommits,
  [], // exclude_repo
  false, // include_merged_pull_requests
  false, // include_discussions
  false, // include_discussions_answers
  undefined, // commits_year (undefined = lifetime contribution window)
);

// Fold private (restricted) commits into the public total the card computed.
const publicCommits = stats.totalCommits;
const { restricted, followers } = await fetchExtraStats();
stats.totalCommits = publicCommits + restricted;
console.log(
  "commits: %d public + %d private = %d total",
  publicCommits,
  restricted,
  stats.totalCommits,
);

// Add stars from repos owned by every org I administer.
const ORGS = await fetchOwnedOrgs();
console.log("owned orgs: %s", ORGS.join(", "));
const personalStars = stats.totalStars;
const orgStars = await Promise.all(ORGS.map(fetchOrgStars));
stats.totalStars = personalStars + orgStars.reduce((a, b) => a + b, 0);
console.log(
  "stars: %d personal + %s = %d total",
  personalStars,
  ORGS.map((o, i) => `${orgStars[i]} ${o}`).join(" + "),
  stats.totalStars,
);

// fetchStats already computed stats.rank using the PUBLIC commit count only.
// Recompute it with the private-inclusive commit total (and org-inclusive star
// total) so the letter grade matches the numbers shown. NOTE: the rank is a percentile whose commit term saturates
// near ~1000 commits (weight 2 of 11; stars/PRs dominate), so extra commits
// nudge the grade rather than vaulting it.
stats.rank = calculateRank({
  all_commits: includeAllCommits,
  commits: stats.totalCommits,
  prs: stats.totalPRs,
  issues: stats.totalIssues,
  reviews: stats.totalReviews,
  repos: 0, // unused by calculateRank
  stars: stats.totalStars,
  followers,
});
console.log("rank recomputed: %s (top %d%%)", stats.rank.level, Math.round(stats.rank.percentile));

const svg = renderStrip(stats);

writeFileSync("github-stats.svg", svg);
console.log("Wrote github-stats.svg (totalCommits=%d)", stats.totalCommits);

// Use a compact grid so labels remain readable at GitHub's mobile profile width.
function renderStrip(s) {
  const fmt = (value) => value.toLocaleString("en-US");
  const topPercent = Math.max(1, Math.round(s.rank.percentile));
  const metrics = [
    { value: fmt(s.totalStars), label: "Stars", detail: "Personal + orgs" },
    { value: fmt(s.totalCommits), label: "Commits", detail: "Last 12 months" },
    { value: fmt(s.totalPRs), label: "Pull requests", detail: "All time" },
    { value: fmt(s.totalIssues), label: "Issues", detail: "All time" },
    { value: fmt(s.contributedTo), label: "Repositories", detail: "Contributed to" },
    { value: s.rank.level, label: "Rank", detail: `Top ${topPercent}%` },
  ];
  const cells = metrics.map(({ value, label, detail }, index) => {
    const x = 24 + (index % 3) * 208;
    const y = 25 + Math.floor(index / 3) * 116;
    return `<g transform="translate(${x} ${y})">
      <text class="label" y="0">${label}</text>
      <text class="value" y="40">${value}</text>
      <text class="detail" y="66">${detail}</text>
    </g>`;
  }).join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="624" height="233" viewBox="0 0 624 233" role="img" aria-labelledby="t">
  <title id="t">GitHub stats: ${s.totalStars} stars, ${s.totalCommits} commits in the last 12 months, ${s.totalPRs} pull requests, ${s.totalIssues} issues, contributed to ${s.contributedTo} repositories, rank ${s.rank.level} (top ${topPercent}%)</title>
  <style>
    svg { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .panel { fill: #f6faf8; }
    .outline, .divider { fill: none; stroke: #cadbd4; }
    .label { fill: #265748; font-size: 17px; font-weight: 600; }
    .value { fill: #142b24; font-size: 33px; font-weight: 700; }
    .detail { fill: #435f55; font-size: 15px; }
    @media (prefers-color-scheme: dark) {
      .panel { fill: #13241e; }
      .outline, .divider { stroke: #345146; }
      .label { fill: #a0d4bd; }
      .value { fill: #f0faf4; }
      .detail { fill: #adc5ba; }
    }
  </style>
  <rect class="panel" x=".5" y=".5" width="623" height="232" rx="14"/>
  <path class="divider" d="M208 1v231M416 1v231M1 116.5h622"/>
  <rect class="outline" x=".5" y=".5" width="623" height="232" rx="14"/>
  <g transform="translate(0 10)">
    ${cells}
  </g>
</svg>
`;
}
