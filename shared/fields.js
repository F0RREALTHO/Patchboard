export const stages = ['Saved', 'In progress', 'In review', 'Merged']
export const types = ['Bug', 'Feature', 'Docs', 'Refactor', 'Test']
export const priorities = ['High', 'Medium', 'Low']

export function parseLink(value) {
  const match = /^https:\/\/github\.com\/([\w-]{1,39})\/([\w.-]{1,100})\/(issues|pull)\/([1-9]\d{0,9})\/?(?:[?#]\S*)?$/i.exec(value.trim())
  if (!match || /^\.+$/.test(match[2])) return null
  const [, owner, repo, kind, number] = match
  const repository = owner.toLowerCase() + '/' + repo.toLowerCase()
  return {
    repository, number,
    key: repository + '#' + number,
    url: 'https://github.com/' + repository + '/' + kind.toLowerCase() + '/' + number
  }
}
