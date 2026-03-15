import { useState, useEffect } from 'react'

const STORAGE_KEY = 'azure-mastery-progress'

const defaultState = {
  completedModules: [],
  quizScores: {},
  lastAccessedModule: null,
  lastAccessedCluster: null,
}

function readStorage() {
  try {
    if (typeof window.storage !== 'undefined') {
      const raw = window.storage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : defaultState
    }
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : defaultState
  } catch {
    return defaultState
  }
}

function writeStorage(data) {
  try {
    const serialised = JSON.stringify(data)
    if (typeof window.storage !== 'undefined') {
      window.storage.setItem(STORAGE_KEY, serialised)
    } else {
      localStorage.setItem(STORAGE_KEY, serialised)
    }
  } catch {
    // silently fail
  }
}

export function useProgress() {
  const [progress, setProgress] = useState(() => readStorage())

  useEffect(() => {
    writeStorage(progress)
  }, [progress])

  function markComplete(moduleId) {
    setProgress(prev => ({
      ...prev,
      completedModules: prev.completedModules.includes(moduleId)
        ? prev.completedModules
        : [...prev.completedModules, moduleId],
    }))
  }

  function saveQuizScore(moduleId, score, total) {
    setProgress(prev => {
      const next = {
        ...prev,
        quizScores: {
          ...prev.quizScores,
          [moduleId]: {
            score,
            total,
            lastAttempt: new Date().toISOString().split('T')[0],
          },
        },
      }
      if (score / total >= 0.8) {
        if (!next.completedModules.includes(moduleId)) {
          next.completedModules = [...next.completedModules, moduleId]
        }
      }
      return next
    })
  }

  function setLastAccessed(moduleId, clusterId) {
    setProgress(prev => ({
      ...prev,
      lastAccessedModule: moduleId,
      lastAccessedCluster: clusterId,
    }))
  }

  function isComplete(moduleId) {
    return progress.completedModules.includes(moduleId)
  }

  function getClusterProgress(modules) {
    const done = modules.filter(m => progress.completedModules.includes(m.id)).length
    return { done, total: modules.length }
  }

  function resetProgress() {
    setProgress(defaultState)
  }

  return {
    progress,
    markComplete,
    saveQuizScore,
    setLastAccessed,
    isComplete,
    getClusterProgress,
    resetProgress,
  }
}
