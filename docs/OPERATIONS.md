# Native profile operations

Use Node 24. Run `npm ci`, `npm run sync`, `npm run generate`, `npm run check` and `npm run build` from the repository root. The generated README is the native profile. The existing Vite site is still published separately.

## Edit and preview

- Edit name, title, subtitle, label, location, interests, currentProjects, company, founder, workplace, goals, learning and availability in config/profile.json. Use currentlyLearning for the learning list. Leave unknown fields empty. Add public HTTPS contacts in config/social.json as links with label and url. All configuration files are public, even for hidden cards.
- Reorder config/technologies.json entries or toggle enabled. Icon provenance is in assets/icons/NOTICE.md.
- Add a project object to config/projects.json. Set name, category, description, technologies and visible. Add an optional image in assets/projects with a lowercase filename and specify artwork and alt. Set wide for a full row. Only add status when verified. GitHub links must occur in the public snapshot. Use config/project-groups.json for aliases and focus labels.
- The glass theme in config/theme.json controls the native hero. The original colors key is for Pages. Inter outlines use the local font package. The crystal and three product illustrations are AI-generated concept artwork. The hero has a static reduced-motion source. Native GitHub controls the surrounding theme and typography.
- Review the GitHub profile at desktop and mobile sizes after publishing. Inspect the source chosen by picture, the mobile technology strip, both project columns and the calendar. GitHub image caches and scheduled jobs can delay changes.

## Release and recovery

The workflow runs on pushes, pull requests, manual dispatch and a 15-minute schedule. Keep secrets out of the repository. Use public data by default. Never paste credentials in build logs. A scheduled run does not guarantee a refresh at an exact minute.

To roll back, pause the workflow, pull main with --ff-only, then use git revert for the release and subsequent automated profile commits in reverse chronological order. Resolve any conflicts, review the diff, run checks and push a regular commit. Restore automation and dispatch manually. The pre-release commit is 45064358971594ed6ca2a38e5ac59f61b880deb7. An independent git bundle can be restored with git clone /path/to/pre-glass.bundle restored-profile.
