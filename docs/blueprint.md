# Blockchain Wallet Security Scanner — Bot specification

**Archetype:** custom

**Voice:** professional and concise — write every user-facing message, button label, error, and empty state in this voice.

A Telegram bot that performs read-only vulnerability probing on public blockchain wallets, generates reports, and enables manual follow-up actions through operator-approved workflows. Scans are scheduled, configurable, and produce persistent findings with actionable recommendations.

> This is the complete contract for the bot. Implement EVERY entry point, flow, feature, integration, and edge case below. The completeness review checks the bot against this document after each build pass.

## Primary audience

- security researchers
- blockchain wallet operators

## Success criteria

- Detects wallet vulnerabilities via scheduled scans
- Delivers actionable reports to operators with interactive controls

## Entry points

Every feature must be reachable from the bot's command/button surface (button-first; only /start and /help are slash commands).

- **/start** (command, actor: user, command: /start) — Display bot status, active scans, and main controls
- **/set_schedule** (command, actor: user, command: /set_schedule) — Configure daily/weekly/paused scan cadence
- **/add_chain** (command, actor: user, command: /add_chain) — Select blockchains for scanning (Ethereum + 2 optional chains)
- **/add_targets** (command, actor: user, command: /add_targets) — Submit address lists or discovery rules
- **/last_reports** (command, actor: user, command: /last_reports) — List recent vulnerability findings with summary details
- **Rescan** (button, actor: user, callback: rescan:{id}) — Trigger re-scan of specific finding
  - inputs: finding_id
  - outputs: rescan_status
- **Export Report** (button, actor: user, callback: export:{id}) — Download full JSON report for finding
  - inputs: finding_id
  - outputs: report_file

## Flows

### Scan Configuration
_Trigger:_ /start

1. Display scan status
2. Show schedule/chain/target controls
3. Save operator preferences

_Data touched:_ ScanJob, Operator

### Vulnerability Detection
_Trigger:_ scheduled scan

1. Discover addresses via rules/lists
2. Run read-only probes
3. Store ProbeResult
4. Generate Report if findings exist

_Data touched:_ Wallet, ProbeResult, Report

### Operator Response
_Trigger:_ Report notification

1. Send summary message with buttons
2. Handle Acknowledge/Rescan/Mark actions
3. Generate export files on request

_Data touched:_ Report, Operator

## Data entities

Durable data (must survive a restart) uses the toolkit's persistent store, never in-memory maps.

- **Wallet** _(retention: persistent)_ — Blockchain address metadata
  - fields: address, chain, balance, token_inventory
- **ProbeResult** _(retention: persistent)_ — Vulnerability scan findings
  - fields: timestamp, wallet, probe_type, findings, severity
- **ScanJob** _(retention: persistent)_ — Scan configuration and status
  - fields: schedule, target_rules, status
- **Report** _(retention: persistent)_ — Compiled vulnerability report
  - fields: findings_summary, recommended_actions
- **Operator** _(retention: persistent)_ — Operator preferences and settings
  - fields: telegram_id, scan_schedule, target_chains

## Integrations

- **Telegram** (required) — Operator notifications and controls
- **Blockchain Indexer** (required) — Read-only wallet data access
Call external APIs against their real contract (correct endpoints, ids, params); credentials from env. Do not fake responses.

## Owner controls

- Configure scan schedule (daily/weekly/paused)
- Select blockchains for scanning
- Define address discovery rules
- Approve manual follow-up actions

## Notifications

- Vulnerability alert summaries with interactive buttons
- Detailed report exports on request
- Scan status updates for scheduled jobs

## Permissions & privacy

- Operator telegram_id stored for notifications
- No personal data collected beyond operator preferences
- All probe results anonymized by wallet address

## Edge cases

- Invalid wallet addresses in submitted lists
- API rate limiting during high-volume scans
- Conflicting probe results requiring manual triage

## Required tests

- End-to-end scan workflow from configuration to report delivery
- Button interaction validation for rescan/export workflows
- Telegram notification formatting across device types

## Assumptions

- Operator has legal rights to scan submitted addresses
- Blockchain read access is rate-limited appropriately
- No automated on-chain actions will be implemented beyond owner approval
