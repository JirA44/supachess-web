import assert from 'node:assert/strict';

// Old UI tests apply only while the UI lives in this repository.
export function isRetiredCoachRedirect(html, page) {
  if (!/<title>Redirection — SupaChess Coach IA<\/title>/.test(html)) return false;
  const destination = 'https://jira44.github.io/supachess/';
  assert.ok(html.includes('rel="canonical" href="' + destination + '"'), page + ' canonical destination');
  assert.ok(html.includes('http-equiv="refresh" content="0;url=' + destination + '"'), page + ' fallback redirect');
  assert.ok(html.includes('location.replace("' + destination + '"+location.search+location.hash)'), page + ' query and hash');
  console.log('SKIP legacy UI checks for ' + page + ' (redirects to SupaChess).');
  return true;
}
