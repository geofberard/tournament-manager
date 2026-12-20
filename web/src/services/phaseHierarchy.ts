import type { Phase, PhaseType } from './apiClient'

export const getRootPhases = (phases: Phase[]): Phase[] =>
  phases
    .filter((phase) => !phase.parentId)
    .slice()
    .sort((firstPhase, secondPhase) => firstPhase.order - secondPhase.order)

export const resolvePhaseType = (phases: Phase[], phase: Phase): PhaseType | undefined => {
  const phasesById = new Map(phases.map((candidate) => [candidate.id, candidate]))
  const visitedIds = new Set<string>()
  let currentPhase: Phase | undefined = phase

  while (currentPhase) {
    if (currentPhase.type) {
      return currentPhase.type
    }
    if (!currentPhase.parentId || visitedIds.has(currentPhase.id)) {
      return undefined
    }
    visitedIds.add(currentPhase.id)
    currentPhase = phasesById.get(currentPhase.parentId)
  }

  return undefined
}

const getPhasesInBranch = (phases: Phase[], rootPhase: Phase): Phase[] => {
  const childrenByParentId = new Map<string, Phase[]>()

  phases.forEach((phase) => {
    if (!phase.parentId) {
      return
    }

    const siblings = childrenByParentId.get(phase.parentId) ?? []
    siblings.push(phase)
    childrenByParentId.set(phase.parentId, siblings)
  })

  childrenByParentId.forEach((children) => {
    children.sort((firstPhase, secondPhase) => firstPhase.order - secondPhase.order)
  })

  const branch: Phase[] = []
  const visitedIds = new Set<string>()
  const visit = (phase: Phase) => {
    if (visitedIds.has(phase.id)) {
      return
    }

    visitedIds.add(phase.id)
    branch.push(phase)

    childrenByParentId.get(phase.id)?.forEach(visit)
  }

  visit(rootPhase)

  return branch
}

export const getPoolPhasesInBranch = (phases: Phase[], rootPhase: Phase): Phase[] =>
  getPhasesInBranch(phases, rootPhase)
    .filter((phase) => resolvePhaseType(phases, phase) === 'POOL')
    .map((phase) => ({ ...phase, type: 'POOL' }))

export type Bracket = {
  phase: Phase
  rounds: Phase[]
}

export const getBracketsInBranch = (phases: Phase[], rootPhase: Phase): Bracket[] => {
  const brackets: Bracket[] = []
  const bracketByPhaseId = new Map<string, Bracket>()

  for (const phase of getPhasesInBranch(phases, rootPhase)) {
    if (phase.type === 'POOL') continue

    const parentBracket = phase.parentId ? bracketByPhaseId.get(phase.parentId) : undefined
    if (parentBracket) {
      parentBracket.rounds.push(phase)
      bracketByPhaseId.set(phase.id, parentBracket)
    } else if (phase.type === 'BRACKET') {
      const bracket = { phase, rounds: [] }
      brackets.push(bracket)
      bracketByPhaseId.set(phase.id, bracket)
    }
  }

  for (const { rounds } of brackets) {
    rounds.sort((firstPhase, secondPhase) => firstPhase.order - secondPhase.order)
  }

  return brackets
}
