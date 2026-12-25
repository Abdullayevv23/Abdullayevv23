# Selected projects

The 15-minute public sync discovers owned repositories using the existing analytics filters. Forks, archives and the profile are excluded by default. GitHub may delay scheduled runs. Only eligible public entries receive automatic links. Never add confidential content to this public configuration. A private showcase requires separate approval and an explicitly sanitized manual entry without a URL.

To override an automatic project, append a record such as:

```json
{"source":"example-public-slug","name":"Example","asset":"cube.jpg","description":"Developer tools","visible":true,"order":10}
```

Use the exact public slug. Omit optional fields to inherit defaults. Set visible to false to suppress a match. A source-bound entry disappears when the public snapshot no longer contains it. The original manual showcases match punctuation-normalized names. Unmatched projects follow manual entries in alphabetical order. The config array is never rewritten by the bot.

Discovery scores names, topics, descriptions, README excerpts and languages. README content is never persisted. The optimized AI-generated library includes cube, commerce, mobile, database, ai, business, bot, web and security JPEGs. Education, fashion and nursery reuse studio slots. Unknown projects use cube.jpg. SVG fingerprints skip repeated rendering. No new commit is needed unless generated content, including actual analytics, changes.

The optional manual JPEG adapter in scripts/artwork.mjs is disconnected from Actions. Only after specific cost approval, set GLASS_IMAGE_ENDPOINT to a trusted HTTPS service accepting JSON prompt, width, height and format and returning raw image/jpeg. Set GLASS_APPROVED_ORIGIN to its exact origin and GLASS_APPROVED_ASSET to a new generic object slug. Provide GLASS_IMAGE_KEY through a local secret manager. Run node scripts/artwork.mjs slug and inspect the result before assigning its filename. Clear the environment afterward. No overwrite, automatic retry or automatic publishing.

Edit the array in config/projects.json. Each visible record needs name, description, order and a local JPEG filename in assets/projects. Use a portrait 480 × 544 image with slot set to null, or a shared 1440 × 544 panorama and slots 0, 1, 2. The first three consecutive slots share one continuous scene. Other arrangements use individual views. Incomplete rows are centered. Use visible false to hide entries. Keep private details out of the entire public file.

Use only verified public repository or demo links. Empty values hide the links. GitHub links must match the public snapshot. Approved Pages demos use the profile host. Run npm run generate and npm run check. Commit both generated showcase SVGs alongside the inputs. The generator skips identical writes. The original AI-generated studio artwork is stored as an optimized JPEG. The static SVG is the default, with a ten-second light animation when motion is allowed.
