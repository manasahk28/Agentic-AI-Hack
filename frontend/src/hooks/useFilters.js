import { useState, useCallback } from 'react'

/**
 * Custom hook for managing filter state
 * @param {Object} initialState - Initial filter state
 * @returns {Object} { filters, setSegment, setSort, reset }
 */
export function useFilters(initialState = { segment: 'all', sort: 'impact_score' }) {
  const [filters, setFilters] = useState(initialState)

  const setSegment = useCallback((segment) => {
    setFilters((prev) => ({
      ...prev,
      segment,
    }))
  }, [])

  const setSort = useCallback((sort) => {
    setFilters((prev) => ({
      ...prev,
      sort,
    }))
  }, [])

  const reset = useCallback(() => {
    setFilters(initialState)
  }, [initialState])

  return {
    filters,
    setSegment,
    setSort,
    reset,
  }
}
