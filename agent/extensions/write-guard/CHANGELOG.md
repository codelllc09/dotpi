# Changelog

## 2026-12-29

- Moved back to `~/.pi/agent/extensions/write-guard/`. Pi loads `index.ts` automatically.

## 0.1.0 (2026-11-28)

### Added

- Initial release in the monorepo. Moved from `~/.pi/agent/extensions/` where it
  lived since 2026-11 as a personal extension; behaviour unchanged. The gate is
  now a pure function (`decide`) with tests. `PI_WRITE_GUARD=off` disables it.
