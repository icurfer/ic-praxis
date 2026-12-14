import { readFileSync } from 'node:fs';

let event;
try {
  event = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // An advisory hook should allow the tool to proceed without usable input.
  process.exit(0);
}

const command = event?.tool_input?.command;
if (typeof command === 'string' && /(?:^|[;&|\n])[ \t]*git[ \t]+push\b/.test(command)) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      additionalContext: 'Praxis multi-session: the main session owns publication. Check outgoing commits and assigned paths, and integrate worker changes from their worktrees before pushing.',
    },
  }));
}
