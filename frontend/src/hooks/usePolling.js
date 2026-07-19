import { useState, useEffect, useRef } from 'react'

/**
 * Custom hook for polling data at intervals
 * @param {Function} fetchFn - Async function to fetch data
 * @param {Number} interval - Poll interval in milliseconds (default: 8000)
 * @returns {Object} { data, loading, error, stop }
 */
export function usePolling(fetchFn, interval = 8000) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const intervalRef = useRef(null)

  useEffect(() => {
    let isMounted = true

    // Initial fetch
    const fetchData = async () => {
      try {
        const result = await fetchFn()
        if (isMounted) {
          setData(result)
          setLoading(false)
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'An error occurred')
          setLoading(false)
        }
      }
    }

    fetchData()

    // Set up polling
    intervalRef.current = setInterval(fetchData, interval)

    return () => {
      isMounted = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [fetchFn, interval])

  const stop = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
  }

  return { data, loading, error, stop }
}
