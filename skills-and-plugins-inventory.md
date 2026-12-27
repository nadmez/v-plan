# Skills and Plugins Inventory

## v-plan workspace (`/Users/nadir/src/react-native/v-plan`)

Open `v-plan` itself as the workspace root in either editor. [Cursor](https://cursor.com/docs/skills) and [Antigravity IDE](https://antigravity.google/docs/skills/) both read the same project-local `.agents/skills/` directory. No global installation was changed.

- Copied from the existing setup: `find-docs`, `karpathy-guidelines`, and `clean-code` (including its references).
- Ported from `catalog-site`: `spec-writer` and `tdd-pipeline`. Use the project versions here, not the copies in Antigravity's global `migrated-settings` plugin. The project versions use native subagents in either editor and read the actual Vitest configuration instead of assuming the web project's test paths.
- Installed from upstream: `expo-native-ui` (Expo), `vercel-react-native-skills` (Vercel), [`skill-creator`](https://www.skills.sh/anthropics/skills/skill-creator) (Anthropic's official skill-authoring workflow), [`frontend-design`](https://www.skills.sh/anthropics/skills/frontend-design) (Anthropic), and [`ui-ux-pro-max`](https://www.skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max). [`skills-lock.json`](skills-lock.json) records their source revisions. Every UI or UX task reads `frontend-design` and `ui-ux-pro-max`; see `.cursor/rules/ui-ux-skills.mdc`.
- Authored for v-plan: [`product-manager`](.agents/skills/product-manager/SKILL.md) owns pilot discovery and MVP decisions; [`product-owner`](.agents/skills/product-owner/SKILL.md) owns backlog and specs; [`project-manager`](.agents/skills/project-manager/SKILL.md) owns delivery sequencing and verification tracking. Each has example scenarios in its `evals/` folder.
- Skill authoring and review work in either editor. Use that editor's fresh subagents for evaluations, or review sample outputs in chat. Anthropic's optional automated description-evaluation scripts call `claude -p`; they are not native Cursor or Antigravity runners.
- **React Doctor in Cursor:** The existing [Marketplace plugin](https://cursor.com/marketplace/skills/react-doctor) is available in this workspace. No second Cursor installation was added.
- **React Doctor in Antigravity:** [Workspace plugin](https://antigravity.google/docs/plugins/) in `.agents/plugins/react-doctor/`. It bundles the same four skills (`react-doctor`, `improve-react`, `improve-threejs`, `performance`) and their license from Cursor's cached upstream snapshot `d8c0517cbf594fd3b88486c116beb58ffcedb7c8`. No hooks run on startup. The diagnostics CLI is invoked on demand by the skills once app code exists.

## 1. Source workspace (`/Users/nadir/src/web/catalog-site`)

- **Skills** (`.cursor/skills/`):
  - `spec-writer` (`/Users/nadir/src/web/catalog-site/.cursor/skills/spec-writer/SKILL.md`)
  - `tdd-pipeline` (`/Users/nadir/src/web/catalog-site/.cursor/skills/tdd-pipeline/SKILL.md`)
- **Rules** (`.cursor/rules/`):
  - `project-catalog-site.mdc` (`/Users/nadir/src/web/catalog-site/.cursor/rules/project-catalog-site.mdc`)
- **Plugins**: None in the workspace.

---

## 2. Shared Global Skills (`~/.agents/skills`)

_(Shared across agents via symlinks / Skills CLI)_

- `clean-code`
- `find-skills`
- `humanizer`
- `modern-web-guidance`
- `vercel-composition-patterns`
- `web-design-guidelines`

---

## 3. Claude Code (`~/.claude`)

- **Skills** (`~/.claude/skills/`):
  - `find-skills`
  - `modern-web-guidance`
  - _(plus `clean-code`, `humanizer`, `vercel-composition-patterns`, `web-design-guidelines` via `~/.agents/skills`)_
- **Plugins** (`~/.claude/plugins/installed_plugins.json`):
  - `humanizer@humanizer` (`v4.0.0`, enabled in `~/.claude/settings.json`)

---

## 4. Antigravity (`~/.gemini/config` & `~/.gemini/antigravity`)

- **User Global Skills** (`~/.gemini/config/skills/`):
  - `find-skills`
  - `modern-web-guidance`
  - _(plus `~/.agents/skills`: `clean-code`, `humanizer`, `vercel-composition-patterns`, `web-design-guidelines`)_
- **Installed Plugins**:
  - `migrated-settings` (`~/.gemini/config/plugins/migrated-settings/`)
    - **Skills**: `find-docs`, `karpathy-guidelines`, `spec-writer`, `tdd-pipeline`
    - **Rules**: `claude-memory.md`, `context7.md`, `karpathy-guidelines.md`
  - `swarm` (enabled in `~/.gemini/config/config.json`)
- **Built-in Antigravity Skills** (`~/.gemini/antigravity/builtin/skills/`):
  - `agy-customizations`, `antigravity_guide`, `automation`, `conversations`, `document_deliverables`, `generative_ui`, `mcp-app-development`, `memory`, `migrate-agent-settings`, `migrate-workflows`, `native_swarm`, `native_swarm_coordination`, `native_swarm_sizing`, `permissioned-github`, `plugin`, `run-workflow`, `swarm_monitor`, `swarm_narrator`, `swarm_pane`, `theme`, `ui-plugin-navigation`

---

## 5. Cursor (`~/.cursor`)

- **User Global Skills** (`~/.cursor/skills/`):
  - `find-docs`
  - `karpathy-guidelines`
- **Built-in Cursor Skills** (`~/.cursor/skills-cursor/`):
  - `agent-sdk-create-agent`, `automate`, `autopilot`, `canvas`, `create-hook`, `create-rule`, `create-skill`, `create-subagent`, `goal`, `loop`, `migrate-to-skills`, `new-repo`, `onboard`, `origin`, `rename-chat`, `review`, `review-bugbot`, `review-security`, `sdk`, `share`, `shell`, `split-to-prs`, `statusline`, `update-cli-config`, `update-cursor-settings`, `visualize`
- **Plugins** (`~/.cursor/plugins/`):
  - **Local** (`~/.cursor/plugins/local/`): None
  - **Cached Marketplace Plugins** (`~/.cursor/plugins/cache/cursor-public/`): `atlassian`, `react-doctor`
