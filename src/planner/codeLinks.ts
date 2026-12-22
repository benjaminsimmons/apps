export interface CodeLink {
  /** What the link reads, such as `planner-paste.md` or `planner-settings-stack`. */
  text: string
  href: string
}

export function repoName(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  // Handle various input formats:
  // - owner/name
  // - github.com/owner/name
  // - https://github.com/owner/name
  // - https://www.github.com/owner/name
  // - https://github.com/owner/name.git
  
  let repo: string | null = null
  
  if (trimmed.includes('github.com')) {
    // Match github.com/owner/name pattern
    const match = trimmed.match(/github\.com\/([^/]+\/[^/]+)(?:\.git)?/)
    if (match) {
      repo = match[1]
    }
  } else if (trimmed.includes('/')) {
    // Direct owner/name format
    const parts = trimmed.split('/')
    if (parts.length === 2) {
      repo = trimmed
    }
  }
  
  if (!repo) return null
  
  // Remove .git suffix if present
  if (repo.endsWith('.git')) {
    repo = repo.slice(0, -4)
  }
  
  const [owner, name] = repo.split('/')
  
  // Validate owner and name contain only allowed characters
  if (!/^[a-zA-Z0-9._-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(name)) {
    return null
  }
  
  return repo
}

export function cardNames(specCards: string): string[] {
  return specCards
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(name => name.includes('.') ? name : `${name}.md`)
}

export function cardLinks(repo: string, branch: string, specCards: string): CodeLink[] {
  const trimmedBranch = branch.trim()
  const ref = trimmedBranch || 'HEAD'
  
  // Split branch into path segments and encode each segment separately
  const encodedRef = ref.split('/').map(segment => encodeURIComponent(segment)).join('/')
  
  return cardNames(specCards).map(name => {
    const encodedName = encodeURIComponent(name)
    return {
      text: name,
      href: `https://github.com/${repo}/blob/${encodedRef}/spec/cards/${encodedName}`
    }
  })
}

export function branchLink(repo: string, branch: string): CodeLink | null {
  const trimmedBranch = branch.trim()
  if (!trimmedBranch) return null
  
  // Split branch into path segments and encode each segment separately
  const encodedBranch = trimmedBranch.split('/').map(segment => encodeURIComponent(segment)).join('/')
  return {
    text: trimmedBranch,
    href: `https://github.com/${repo}/tree/${encodedBranch}`
  }
}
