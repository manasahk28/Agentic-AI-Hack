import React, { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout'
import IngestWidget from '../components/IngestWidget'
import StatHeader from '../components/StatHeader'
import QueryBar from '../components/QueryBar'
import RoadmapBrief from '../components/RoadmapBrief'
import FilterBar from '../components/FilterBar'
import ThemeCard from '../components/ThemeCard'
import TrendChart from '../components/TrendChart'
import { getStats, getThemes, getTrends } from '../lib/api'
import { useFilters } from '../hooks/useFilters'

const SKELETON_CARD = () => (
  <motion.div
    className="card-elevated p-5 space-y-4"
    animate={{ opacity: [0.5, 1, 0.5] }}
    transition={{ duration: 1.5, repeat: Infinity }}
  >
    <div className="h-6 bg-bg-elevated rounded w-3/4"></div>
    <div className="h-20 bg-bg-elevated rounded"></div>
    <div className="h-2 bg-bg-elevated rounded"></div>
  </motion.div>
)

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({})
  const [themes, setThemes] = useState([])
  const [trends, setTrends] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const { filters, setSegment, setSort, reset } = useFilters()

  // Fetch all data
  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [statsRes, themesRes, trendsRes] = await Promise.all([
        getStats(),
        getThemes({ segment: filters.segment !== 'all' ? filters.segment : undefined }),
        getTrends(),
      ])

      setStats(statsRes)

      // Sort themes based on activeSort
      let sortedThemes = themesRes?.themes || []
      // Sort themes based on activeSort

      switch (filters.sort) {
        case 'frequency':
          sortedThemes.sort((a, b) => (b.frequency || 0) - (a.frequency || 0))
          break
        case 'severity':
          sortedThemes.sort((a, b) => (b.avg_severity || 0) - (a.avg_severity || 0))
          break
        case 'newest':
          // Sort by frequency (proxy for newest/most recent activity)
          sortedThemes.sort((a, b) => (b.frequency || 0) - (a.frequency || 0))
          break
        case 'impact_score':
        default:
          sortedThemes.sort((a, b) => (b.impact_score || 0) - (a.impact_score || 0))
          break
      }

      setThemes(sortedThemes)
      setTrends(trendsRes?.trends || [])
    } catch (err) {
      console.error('Fetch error:', err)
      setError(err.message || 'Failed to load data')
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [filters.segment, filters.sort])

  // Initial load
  useEffect(() => {
    fetchData()
  }, [fetchData, refreshKey])

  // Poll stats every 8 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const statsRes = await getStats()
        setStats(statsRes)
      } catch (err) {
        console.error('Poll error:', err)
      }
    }, 8000)

    return () => clearInterval(interval)
  }, [])

  const handleNewInsights = useCallback(async () => {
    // Immediately fetch updated stats and themes without delay
    try {
      console.log('[Dashboard] handleNewInsights called - fetching fresh data...')
      
      // Fetch all data in parallel
      const [statsRes, themesRes, trendsRes] = await Promise.all([
        getStats(),
        getThemes({ segment: filters.segment !== 'all' ? filters.segment : undefined }),
        getTrends(),
      ])

      // Update state immediately
      setStats(statsRes)
      console.log('[Dashboard] Stats updated:', statsRes.total_insights)

      // Sort themes
      let sortedThemes = themesRes?.themes || []
      // Sort themes

      switch (filters.sort) {
        case 'frequency':
          sortedThemes.sort((a, b) => (b.frequency || 0) - (a.frequency || 0))
          break
        case 'severity':
          sortedThemes.sort((a, b) => (b.avg_severity || 0) - (a.avg_severity || 0))
          break
        case 'newest':
          // Sort by frequency (proxy for newest/most recent activity)
          sortedThemes.sort((a, b) => (b.frequency || 0) - (a.frequency || 0))
          break
        case 'impact_score':
        default:
          sortedThemes.sort((a, b) => (b.impact_score || 0) - (a.impact_score || 0))
          break
      }

      setThemes(sortedThemes)
      setTrends(trendsRes?.trends || [])
      
      console.log('[Dashboard] Dashboard refreshed with', sortedThemes.length, 'themes')
      toast.success(`✓ Dashboard updated! ${statsRes.total_insights} total insights`)
      
    } catch (err) {
      console.error('[Dashboard] Update error:', err)
      toast.error('Failed to update dashboard')
    }
  }, [filters.segment, filters.sort])


  const handleThemeClick = (themeName) => {

    navigate(`/theme/${encodeURIComponent(themeName)}`)
  }

  const handleRetry = () => {
    fetchData()
  }

  // Main Content
  const mainContent = (
    <div className="flex-1 px-6 py-6 space-y-8 max-w-7xl mx-auto w-full">
      {/* Header Stats */}
      {!loading && <StatHeader stats={stats} />}

      {/* Query Bar */}
      <QueryBar />

      {/* Roadmap Brief */}
      {!loading && <RoadmapBrief />}

      {/* Filters - moved below roadmap brief */}
      {!loading && (
        <FilterBar
          activeSegment={filters.segment}
          onSegmentChange={setSegment}
          activeSort={filters.sort}
          onSortChange={setSort}
          themeCount={themes.length}
        />
      )}
      {/* Error State */}
      {error && (
        <motion.div
          className="card-elevated border-red-300 bg-red-50 p-6 text-center space-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p className="text-red-600 font-medium">{error}</p>
          <button
            className="px-6 py-2 bg-red-100 border border-red-300 rounded-lg text-red-600 
                       hover:bg-red-200 transition-all"
          >
            Try Again
          </button>
        </motion.div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <SKELETON_CARD key={i} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && themes.length === 0 && !error && (
        <motion.div
          className="flex flex-col items-center justify-center py-16 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-5xl mb-4">📝</div>
          <h3 className="text-xl font-bold text-text-primary mb-2">No insights yet</h3>
          <p className="text-text-muted">Paste your first customer transcript in the sidebar to get started</p>
        </motion.div>
      )}

      {/* Theme Cards Grid */}
      {!loading && themes.length > 0 && (
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <AnimatePresence>
            {themes.map((theme, idx) => (
              <ThemeCard
                key={theme.theme || idx}
                theme={theme}
                rank={idx}
                onClick={() => handleThemeClick(theme.theme)}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Trends Chart */}
      {!loading && trends.length > 0 && <TrendChart trends={trends} />}
    </div>
  )

  // Sidebar Content
  const sidebarContent = (
    <div className="px-4 py-4 space-y-4">
      <IngestWidget onNewInsights={handleNewInsights} />
    </div>
  )

  return <Layout main={mainContent} sidebar={sidebarContent} />
}
