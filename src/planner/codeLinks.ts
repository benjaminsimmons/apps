export interface CodeLink {
  /** What the link reads, such as `planner-paste.md` or `planner-settings-stack`. */
  text: string
  href: string
}

function azureBase(repo: string): string | null {
  if (!repo.startsWith('dev.azure.com/')) return null
  
  const parts = repo.split('/')
  if (parts.length !== 5 || parts[3] !== '_git') return null
  
  // The base URL should include the repository name in the path
  return `https://dev.azure.com/${parts.slice(1, 5).map(encodeURIComponent).join('/')}`
}

export function repoName(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  // Handle Azure DevOps format
  const azureMatch = trimmed.match(/^(?:https?:\/\/)?(?:[^@/]+@)?dev\.azure\.com\/([^/?#]+)\/([^/?#]+)\/_git\/([^/?#]+)\/?(?:[?#].*)?$/)
  if (azureMatch) {
    const [, org, project, repo] = azureMatch
    // Validate org format
    if (!/^[a-zA-Z0-9._-]+$/.test(org)) return null
    // Validate project and repo are non-blank and don't contain '/'
    if (!project || project.includes('/') || !repo || repo.includes('/')) return null
    // Decode the components, handling invalid URI encoding gracefully
    let decodedOrg, decodedProject, decodedRepo
    try {
      decodedOrg = decodeURIComponent(org)
      decodedProject = decodeURIComponent(project)
      decodedRepo = decodeURIComponent(repo)
    } catch {
      return null
    }
    return `dev.azure.com/${decodedOrg}/${decodedProject}/_git/${decodedRepo}`
  }

  // Handle older Azure DevOps format
  const oldAzureMatch = trimmed.match(/^(?:https?:\/\/)?([^./@]+)\.visualstudio\.com\/([^/?#]+)\/_git\/([^/?#]+)\/?(?:[?#].*)?$/)
  if (oldAzureMatch) {
    const [, org, project, repo] = oldAzureMatch
    // Validate org format
    if (!/^[a-zA-Z0-9._-]+$/.test(org)) return null
    // Validate project and repo are non-blank and don't contain '/'
    if (!project || project.includes('/') || !repo || repo.includes('/')) return null
    // Decode the components, handling invalid URI encoding gracefully
    let decodedOrg, decodedProject, decodedRepo
    try {
      decodedOrg = decodeURIComponent(org)
      decodedProject = decodeURIComponent(project)
      decodedRepo = decodeURIComponent(repo)
    } catch {
      return null
    }
    return `dev.azure.com/${decodedOrg}/${decodedProject}/_git/${decodedRepo}`
  }

  // Handle GitHub format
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
  
  if (repo.startsWith('dev.azure.com/')) {
    const base = azureBase(repo)
    if (!base) return []
    
    return cardNames(specCards).map(name => {
      const encodedPath = encodeURIComponent(`/spec/cards/${name}`)
      let href = `${base}?path=${encodedPath}`
      if (trimmedBranch) {
        const encodedBranch = encodeURIComponent(trimmedBranch)
        href += `&version=GB${encodedBranch}`
      }
      return {
        text: name,
        href
      }
    })
  } else {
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
}

export function branchLink(repo: string, branch: string): CodeLink | null {
  const trimmedBranch = branch.trim()
  if (!trimmedBranch) return null
  
  if (repo.startsWith('dev.azure.com/')) {
    const base = azureBase(repo)
    if (!base) return null
    
    const encodedBranch = encodeURIComponent(trimmedBranch)
    return {
      text: trimmedBranch,
      href: `${base}?version=GB${encodedBranch}`
    }
  } else {
    // Split branch into path segments and encode each segment separately
    const encodedBranch = trimmedBranch.split('/').map(segment => encodeURIComponent(segment)).join('/')
    return {
      text: trimmedBranch,
      href: `https://github.com/${repo}/tree/${encodedBranch}`
    }
  }
}
