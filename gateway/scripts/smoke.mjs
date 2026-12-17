const BASE = process.env.GATEWAY_URL ?? 'http://localhost:4000';

async function main() {
  const health = await fetch(`${BASE}/health`);
  if (!health.ok) throw new Error(`Gateway /health failed: ${health.status}`);
  const healthJson = await health.json();
  console.log('Gateway /health:', healthJson.data);

  const rounds = await fetch(`${BASE}/api/catalogue/rounds?academicYear=2026`);
  if (!rounds.ok) throw new Error(`Catalogue rounds failed: ${rounds.status}`);
  const roundsJson = await rounds.json();
  console.log('Catalogue rounds count:', roundsJson.data?.items?.length ?? 0);

  const colleges = await fetch(`${BASE}/api/catalogue/colleges?academicYear=2026&limit=5`);
  if (!colleges.ok) throw new Error(`Catalogue colleges failed: ${colleges.status}`);
  const collegesJson = await colleges.json();
  console.log('Catalogue colleges sample:', collegesJson.data?.items?.length ?? 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
