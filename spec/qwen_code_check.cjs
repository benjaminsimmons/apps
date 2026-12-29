// Run by Qwen Code after each edit (spec/qwen_code.py): the type errors, and the lint errors of the changed files, so
// the model sees them at once instead of at the end.
const { spawnSync } = require('child_process')
const app = process.cwd()
const run = (c, ...a) => spawnSync(c, a, { cwd: app, encoding: 'utf8' }).stdout || ''
const types = run('npx', 'tsc', '-b').split('\n').filter((l) => /^\S+\(\d+,\d+\): error/.test(l))
const changed = run('git', 'status', '--porcelain', '-uall', '--', 'src', 'tests', 'e2e').split('\n').map((l) => l.slice(3)).filter((f) => /\.tsx?$/.test(f))
let lints = []
try {
  if (changed.length > 0) lints = JSON.parse(run('npx', 'eslint', '--quiet', '--format', 'json', ...changed))
    .flatMap((f) => f.messages.map((m) => f.filePath.replace(app + '/', '') + '(' + m.line + '): lint: ' + m.message))
} catch { /* a file just removed */ }
const all = [...types, ...lints]
const say = all.length > 0 ? 'CHECK after this edit found ' + all.length + ' error(s):\n' + all.slice(0, 12).join('\n') : 'CHECK after this edit: no type or lint errors.'
console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: say } }))
