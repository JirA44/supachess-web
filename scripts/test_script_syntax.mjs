import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { Script } from 'node:vm';


const root = process.argv[2];
const files = execFileSync('git', ['ls-files', '*.html', '*.js'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

let checked = 0;
const failures = [];


for (const rel of files) {
  const abs = join(root, rel);
  const content = readFileSync(abs, 'utf8');

  const sources = [];
  if (rel.endsWith('.html')) {
    // A literal </script> inside a JS string ends the block in the browser, so
    // the recovered text is what actually runs.
    const blocks = [...content.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
    for (const block of blocks) {
      const tag = block[0].slice(0, block[0].indexOf('>'));
      const json = /\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(tag);
      sources.push({code:block[1], json, module:/\btype\s*=\s*["']module["']/i.test(tag)});
    }
  } else {
    sources.push({code:content, module:/^\s*(?:export\b|import\s+[^ (])/m.test(content)});
  }

  for (const [i, src] of sources.entries()) {
    try {
      if (src.json) JSON.parse(src.code);
      else if (src.module) execFileSync(process.execPath, ['--input-type=module', '--check'], {input:src.code, stdio:'pipe'});
      else new Script(src.code, {filename:rel});
      checked++;
    } catch (err) {
      const msg = String(err.stderr || err.stdout || err.message).split('\n').slice(0, 4).join(' | ');
      failures.push(`${rel} block#${i + 1}: ${msg}`);
    }
  }
}

console.log(`checked ${checked} scripts`);
if (failures.length) {
  console.log(`\nFAILURES (${failures.length}):`);
  for (const f of failures) console.log('  ' + f);
  process.exit(1);
}
console.log('all clean');
