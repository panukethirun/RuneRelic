import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
function cap(...args) {
  const result = spawnSync('npx', ['--no-install', 'cap', ...args], {stdio:'inherit',shell:process.platform==='win32'});
  if (result.status !== 0) process.exit(result.status || 1);
}
for(const p of ['ios','android']) if(!existsSync(p)) cap('add',p);
cap('sync');
