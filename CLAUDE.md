@AGENTS.md

## Claude-specific notes

Guards configured in `.claude/settings.json` (these run only in Claude Code):

- **Port 3000** rule is enforced by `.claude/hooks/block-port-3000.js` (PreToolUse on Bash).
- **Vercel read-only**: mutating `vercel` CLI commands are blocked by
  `.claude/hooks/block-vercel-writes.js` (PreToolUse on Bash).
- **Permission denies**: `mcp__supabase-server__apply_migration` and the Vercel MCP write tools
  (toolbar reactions/replies/edits, `get_access_to_vercel_url`) are denied.
