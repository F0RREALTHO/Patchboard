import { randomUUID } from 'node:crypto'
import { parseLink } from '../shared/fields.js'

// Illustrative cards only. The demo never contacts GitHub.
const rows = [
  ['vercel/next.js', 7214, 'Handle empty routes in the app router', 'Bug', 'High', 'Saved', 0.5, 'Start with a failing routing test.'],
  ['vitejs/vite', 1832, 'Document environment variable precedence', 'Docs', 'Low', 'Saved', 6, 'Compare mode-specific files with local overrides.'],
  ['tailwindlabs/tailwindcss', 982, 'Add logical spacing utilities', 'Feature', 'Medium', 'Saved', 48, 'Check both writing directions.'],
  ['facebook/react', 2871, 'Fix focus loss on input re-render', 'Bug', 'High', 'In progress', 1, 'Reproduce with a controlled input and record focus after typing.'],
  ['supabase/supabase', 4156, 'Add keyboard navigation to the table editor', 'Feature', 'Medium', 'In progress', 24, 'Cover arrow keys and Escape.'],
  ['nodejs/node', 5432, 'Simplify stream error handling', 'Refactor', 'Medium', 'In review', 2, 'Follow up on review feedback about cleanup.'],
  ['vuejs/core', 1163, 'Cover nested suspense boundaries', 'Test', 'Low', 'In review', 72, 'Wait for CI on all supported runtimes.'],
  ['vitejs/vite', 1754, 'Update the plugin API examples', 'Docs', 'Low', 'Merged', 5, 'Check the next docs deployment.'],
  ['vercel/next.js', 7043, 'Prevent duplicate image preloads', 'Bug', 'High', 'Merged', 96, 'Include this change in the release notes.']
]

export function sampleItems() {
  return rows.map(([repo, number, title, type, priority, stage, hours, notes]) => {
    const kind = ['In review', 'Merged'].includes(stage) ? 'pull' : 'issues'
    return {
      _id: randomUUID(), revision: 1, title, stage, type, priority, notes,
      ...parseLink('https://github.com/' + repo + '/' + kind + '/' + number),
      updatedAt: new Date(Date.now() - hours * 3600000)
    }
  })
}
