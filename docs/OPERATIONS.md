# Cyber profile

Use Node.js 24 and npm. Run npm ci, npm run sync, npm run generate, npm run check and npm run build. Preview dist with npm run preview at the configured project subpath. A scheduled GitHub Actions run refreshes the public snapshot daily at 03:17 UTC. The Actions tab also supports manual refresh. A main push tests, generates and deploys. Pull requests run read-only checks.

## Content

Edit config/profile.json. Use HTTPS for contact links, avatar overrides and resumeUrl. Only add contact details intended for public display. Keep socialLinks as an array of objects with label and url. Empty fields stay hidden. featuredRepositories lists exact public repository names. The README is generated and should not be edited directly.

Edit config/theme.json for palette, typography, radius, section visibility, background effects and motion. The bundled fonts are JetBrains Mono and Inter. For a new font, add a local font face. Available sort keys are updated, stars, name and featured. Languages are grouped by each public repository's primary language. A project without a detected language is omitted from that chart.

## Safety and recovery

Only public data belongs in this repository. The sync job uses the ephemeral Actions token and retains the previous valid snapshot on failure. Do not add a personal token to source or config. Generated SVGs and data are under assets/generated. The portfolio is a separate static artifact with no credentials.

For rollback disable the scheduled workflow first. Revert generated updates in reverse chronological order before reverting the source change on main. Do not force-push. Restore a previous Pages artifact through a known good workflow run or unpublish the site in Settings > Pages if the previous profile did not use Pages.
