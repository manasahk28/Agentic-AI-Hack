import React, { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Filter, Trash2, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react'
import toast from 'react-hot-toast'
import Layout from '../components/Layout'
import ExpandableText from '../components/ExpandableText'
import { getInsights, deleteInsight } from '../lib/api'
import { formatDate } from '../utils/formatters'

const INSIGHTS_PER_PAGE = 20
export default function InsightsLibrary() {
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [deleting, setDeleting] = useState(null)

  // Filter state
  const [filters, setFilters] = useState({
    segment: '',
    theme: '',
    sentiment: '',
    minSeverity: 1,
    maxSeverity: 5,
  })

  // Fetch insights
  const fetchInsights = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await getInsights({
        segment: filters.segment || undefined,
        theme: filters.theme || undefined,
        sentiment: filters.sentiment || undefined,
        min_severity: filters.minSeverity,
        max_severity: filters.maxSeverity,
        skip: currentPage * INSIGHTS_PER_PAGE,
        limit: INSIGHTS_PER_PAGE,
      })

      if (response.error) {
        setError(response.error)
        setInsights([])
      } else {
        setInsights(response.insights || [])
        setTotalCount(response.total || 0)
      }
    } catch (err) {
      console.error('Fetch error:', err)
      setError(err.message || 'Failed to load insights')
      toast.error('Failed to load insights')
    } finally {
      setLoading(false)
    }
  }, [filters, currentPage])

  useEffect(() => {
    fetchInsights()
  }, [fetchInsights])

  // Handle delete

  const handleDelete = async (insightId) => {
    if (!window.confirm('Are you sure you want to delete this insight?')) {
      return
    }

    setDeleting(insightId)
    try {
      await deleteInsight(insightId)
      setInsights((prev) => prev.filter((insight) => insight._id !== insightId))
      setTotalCount((prev) => Math.max(0, prev - 1))
      toast.success('Insight deleted')
    } catch (err) {
      console.error('Delete error:', err)
      toast.error('Failed to delete insight')
    } finally {
      setDeleting(null)
    }
  }


  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(0) // Reset to first page
  }

  // Calculate pagination
  const totalPages = Math.ceil(totalCount / INSIGHTS_PER_PAGE)
  const canPrevPage = currentPage > 0
  const canNextPage = currentPage < totalPages - 1

  const getSeverityColor = (severity) => {
    const colors = {
      5: 'bg-red-100 text-red-800 border-red-300',
      4: 'bg-orange-100 text-orange-800 border-orange-300',
      3: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      2: 'bg-green-100 text-green-800 border-green-300',
      1: 'bg-green-50 text-green-700 border-green-200',
    }
    return colors[severity] || colors[1]
  }

  const getSentimentColor = (sentiment) => {
    const colors = {
      positive: 'bg-green-50 text-green-700 border-green-200',
      neutral: 'bg-gray-100 text-gray-700 border-gray-300',
      negative: 'bg-red-50 text-red-700 border-red-200',
    }
    return colors[sentiment] || colors.neutral
  }

  const mainContent = (
    <div className="flex-1 px-6 py-6 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-text-primary">Insights Library</h1>
        <p className="text-text-muted">View, filter, and manage all extracted customer insights</p>
      </div>

      {/* Filters */}
      <motion.div
        className="card-elevated p-6 space-y-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Filter size={18} className="text-indigo-500" />
          <h2 className="font-semibold text-text-primary">Filters</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Segment Filter */}
          <div>
            <label className="block text-sm font-medium text-text-muted mb-2">
              Segment
            </label>
            <select
              value={filters.segment}
              onChange={(e) => handleFilterChange('segment', e.target.value)}
              className="w-full px-3 py-2 bg-bg-primary border border-border rounded-lg
                         text-text-primary hover:border-indigo-400 focus:border-indigo-500
                         focus:ring-2 focus:ring-indigo-500/20 transition"
            >
              <option value="">All Segments</option>
              <option value="enterprise">Enterprise</option>
              <option value="smb">SMB</option>
              <option value="free">Free</option>
            </select>
          </div>

          {/* Theme Filter */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-text-muted mb-2">
              Theme (Search)
            </label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-text-muted" />
              <input
                type="text"
                placeholder="e.g., Onboarding, Performance..."
                value={filters.theme}
                onChange={(e) => handleFilterChange('theme', e.target.value)}
                className="w-full pl-10 pr-3 py-2 bg-bg-primary border border-border rounded-lg
                           text-text-primary placeholder-text-muted hover:border-indigo-400
                           focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
              />
            </div>
          </div>

          {/* Sentiment Filter */}
          <div>
            <label className="block text-sm font-medium text-text-muted mb-2">
              Sentiment
            </label>
            <select
              value={filters.sentiment}
              onChange={(e) => handleFilterChange('sentiment', e.target.value)}
              className="w-full px-3 py-2 bg-bg-primary border border-border rounded-lg
                         text-text-primary hover:border-indigo-400 focus:border-indigo-500
                         focus:ring-2 focus:ring-indigo-500/20 transition"
            >
              <option value="">All Sentiments</option>
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Negative</option>
            </select>
          </div>

          {/* Min Severity */}
          <div>
            <label className="block text-sm font-medium text-text-muted mb-2">
              Min Severity
            </label>
            <select
              value={filters.minSeverity}
              onChange={(e) => handleFilterChange('minSeverity', parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-bg-primary border border-border rounded-lg
                         text-text-primary hover:border-indigo-400 focus:border-indigo-500
                         focus:ring-2 focus:ring-indigo-500/20 transition"
            >
              <option value={1}>1 - Low</option>
              <option value={2}>2 - Medium</option>
              <option value={3}>3 - High</option>
              <option value={4}>4 - Very High</option>
              <option value={5}>5 - Critical</option>
            </select>
          </div>

          {/* Max Severity */}
          <div>
            <label className="block text-sm font-medium text-text-muted mb-2">
              Max Severity
            </label>
            <select
              value={filters.maxSeverity}
              onChange={(e) => handleFilterChange('maxSeverity', parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-bg-primary border border-border rounded-lg
                         text-text-primary hover:border-indigo-400 focus:border-indigo-500
                         focus:ring-2 focus:ring-indigo-500/20 transition"
            >
              <option value={1}>1 - Low</option>
              <option value={2}>2 - Medium</option>
              <option value={3}>3 - High</option>
              <option value={4}>4 - Very High</option>
              <option value={5}>5 - Critical</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Results Info */}
      <div className="flex items-center justify-between text-sm text-text-muted">
        <span>
          Showing {insights.length > 0 ? currentPage * INSIGHTS_PER_PAGE + 1 : 0} to
          {' '}
          {Math.min((currentPage + 1) * INSIGHTS_PER_PAGE, totalCount)} of {totalCount} insights
        </span>
      </div>

      {/* Error State */}
      {error && (
        <motion.div
          className="card-elevated border-red-300 bg-red-50 p-6 text-center space-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchInsights}
            className="px-6 py-2 bg-red-100 border border-red-300 rounded-lg text-red-600
                       hover:bg-red-200 transition-all"
          >
            Try Again
          </button>
        </motion.div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="card-elevated p-4 h-24"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && insights.length === 0 && !error && (
        <motion.div
          className="flex flex-col items-center justify-center py-16 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-5xl mb-4">📚</div>
          <h3 className="text-xl font-bold text-text-primary mb-2">No insights found</h3>
          <p className="text-text-muted max-w-md">
            Try adjusting your filters or extract new insights by uploading audio/video or transcripts
          </p>
        </motion.div>
      )}

      {/* Insights Grid */}
      {!loading && insights.length > 0 && (
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <AnimatePresence>
            {insights.map((insight, idx) => (
              <motion.div
                key={insight._id}
                className="card-elevated p-6 space-y-3 hover:border-indigo-300 transition-colors"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: idx * 0.05 }}
              >
                {/* Header: Theme, Segment, Date */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-text-primary truncate">
                      {insight.theme || 'Untitled'}
                    </h3>
                    <p className="text-sm text-text-muted mt-1">
                      {insight.pain_point || 'No pain point'}
                    </p>
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDelete(insight._id)}
                    disabled={deleting === insight._id}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all
                               disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Delete insight"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                {/* Quote with Show More */}
                {insight.quote && <ExpandableText text={insight.quote} maxLength={150} />}

                {/* Badges Row */}
                <div className="flex flex-wrap gap-2 items-center">
                  {/* Severity */}
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full border ${getSeverityColor(
                      insight.severity
                    )}`}
                  >
                    Severity: {insight.severity}/5
                  </span>

                  {/* Segment */}
                  {insight.segment && (
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {insight.segment.charAt(0).toUpperCase() + insight.segment.slice(1)}
                    </span>
                  )}

                  {/* Sentiment */}
                  {insight.sentiment && (
                    <span
                      className={`px-3 py-1 text-xs font-semibold rounded-full border ${getSentimentColor(
                        insight.sentiment
                      )}`}
                    >
                      {insight.sentiment.charAt(0).toUpperCase() + insight.sentiment.slice(1)}
                    </span>
                  )}

                  {/* Source Type */}
                  {insight.source_type && (
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                      {insight.source_type.charAt(0).toUpperCase() + insight.source_type.slice(1)}
                    </span>
                  )}

                  {/* Date */}
                  <span className="ml-auto text-xs text-text-muted">
                    {formatDate(insight.created_at)}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}


      {/* Pagination */}
      {!loading && insights.length > 0 && totalPages > 1 && (
        <motion.div
          className="flex items-center justify-center gap-4 mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <button
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={!canPrevPage}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white rounded-lg
                       hover:bg-indigo-600 disabled:bg-bg-elevated disabled:text-text-muted
                       disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft size={18} />
            Previous
          </button>

          <div className="flex items-center gap-2">
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNum = i
              if (totalPages > 5 && currentPage > 2) {
                pageNum = currentPage - 2 + i
              }
              if (pageNum >= totalPages) return null

              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-10 h-10 rounded-lg font-medium transition-all ${
                    currentPage === pageNum
                      ? 'bg-indigo-500 text-white'
                      : 'bg-bg-elevated text-text-primary hover:bg-indigo-100'
                  }`}
                >
                  {pageNum + 1}
                </button>
              )
            })}
          </div>

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={!canNextPage}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white rounded-lg
                       hover:bg-indigo-600 disabled:bg-bg-elevated disabled:text-text-muted
                       disabled:cursor-not-allowed transition-all"
          >
            Next
            <ChevronRight size={18} />
          </button>
        </motion.div>
      )}
    </div>
  )

  return <Layout main={mainContent} />
}
