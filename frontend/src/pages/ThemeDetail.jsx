import React, { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, Loader, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { getInsights } from '../lib/api'
import { formatSeverity } from '../utils/formatters'
import Layout from '../components/Layout'

const InsightCard = ({ insight, index }) => {
  const severityInfo = formatSeverity(insight.severity || 0)

  const sentimentColors = {
    positive: 'bg-green-100 text-green-600 border-green-300',
    neutral: 'bg-yellow-100 text-yellow-600 border-yellow-300',
    negative: 'bg-red-100 text-red-600 border-red-300',
  }


  return (
    <motion.div
      className="card-elevated p-5 space-y-3 border-l-4 border-l-indigo-500"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {/* Segment Pill */}
          {insight.segment && (
            <span className="inline-block px-2 py-0.5 bg-indigo-100 text-indigo-600 text-xs 
                           font-medium rounded mb-2 capitalize">
              {insight.segment}
            </span>
          )}


          {/* Severity + Sentiment */}
          <div className="flex items-center gap-2 mb-3">
            {/* Severity */}
            <div className="flex items-center gap-1">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: severityInfo.color }}
              ></div>
              <span className="text-xs text-text-muted">{severityInfo.label}</span>
            </div>

            {/* Sentiment */}
            {insight.sentiment && (
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border ${
                  sentimentColors[insight.sentiment] || sentimentColors.neutral
                }`}
              >
                {insight.sentiment.charAt(0).toUpperCase() + insight.sentiment.slice(1)}
              </span>
            )}
          </div>

          {/* Pain Point */}
          <p className="text-text-primary font-semibold text-sm mb-2">
            {insight.pain_point || 'No title'}
          </p>
        </div>
      </div>

      {/* Quote Block */}
      {insight.quote && (
        <div className="pl-3 border-l-2 border-indigo-500/50 py-2">
          <p className="text-text-muted italic text-sm">
            "{insight.quote}"
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs text-text-muted">
        <span>{insight.source_type || 'Unknown'}</span>
        <span>{insight.time_ago || 'Recently'}</span>
      </div>
    </motion.div>
  )
}

export default function ThemeDetail() {
  const { themeName } = useParams()
  const navigate = useNavigate()
  const decodedThemeName = decodeURIComponent(themeName || '')

  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [severityFilter, setSeverityFilter] = useState('all')
  const [sentimentFilter, setSentimentFilter] = useState('all')

  // Fetch insights for this theme
  useEffect(() => {
    const fetchInsights = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await getInsights({ theme: decodedThemeName })
        setInsights(response?.insights || [])
      } catch (err) {
        console.error('Fetch error:', err)
        setError('Failed to load insights')
        toast.error('Failed to load theme insights')
      } finally {
        setLoading(false)
      }
    }

    if (decodedThemeName) {
      fetchInsights()
    }
  }, [decodedThemeName])

  // Filter and sort insights
  const filteredInsights = useMemo(() => {
    let filtered = [...insights]

    // Severity filter
    if (severityFilter !== 'all') {
      if (severityFilter === '1-2') {
        filtered = filtered.filter((i) => i.severity <= 2)
      } else if (severityFilter === '3') {
        filtered = filtered.filter((i) => i.severity === 3)
      } else if (severityFilter === '4-5') {
        filtered = filtered.filter((i) => i.severity >= 4)
      }
    }

    // Sentiment filter
    if (sentimentFilter !== 'all') {
      filtered = filtered.filter((i) => i.sentiment?.toLowerCase() === sentimentFilter.toLowerCase())
    }

    // Sort by severity desc, then by recency
    filtered.sort((a, b) => {
      if (b.severity !== a.severity) return b.severity - a.severity
      return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    })

    return filtered
  }, [insights, severityFilter, sentimentFilter])

  // Calculate statistics
  const stats = useMemo(() => {
    if (insights.length === 0) return {}

    const severityDist = {}
    const sentimentDist = { positive: 0, neutral: 0, negative: 0 }
    const segmentDist = {}

    insights.forEach((i) => {
      severityDist[i.severity] = (severityDist[i.severity] || 0) + 1
      sentimentDist[i.sentiment] = (sentimentDist[i.sentiment] || 0) + 1
      segmentDist[i.segment] = (segmentDist[i.segment] || 0) + 1
    })

    const avgSeverity = insights.reduce((sum, i) => sum + (i.severity || 0), 0) / insights.length
    const frequency = insights.length

    return { severityDist, sentimentDist, segmentDist, avgSeverity, frequency }
  }, [insights])

  // Main Content
  const mainContent = (
    <div className="flex-1 px-6 py-6 space-y-6 max-w-6xl mx-auto w-full">
      {/* Header */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          <ChevronLeft size={18} />
          <span className="text-sm font-medium">Back to Dashboard</span>
        </button>

        {/* Title */}
        <h1 className="text-4xl font-bold text-text-primary">{decodedThemeName}</h1>

        {/* Stats Row */}
        {!loading && stats && (
          <div className="flex flex-wrap gap-6 pt-2">
            <div>
              <p className="text-text-muted text-xs mb-1">Total Insights</p>
              <p className="text-2xl font-bold text-text-primary">{stats.frequency || 0}</p>
            </div>
            <div>
              <p className="text-text-muted text-xs mb-1">Avg Severity</p>
              <p className="text-2xl font-bold text-text-primary">
                {stats.avgSeverity ? stats.avgSeverity.toFixed(1) : 0}/5
              </p>
            </div>
            <div>
              <p className="text-text-muted text-xs mb-1">Top Segments</p>
              <p className="text-text-primary text-sm">
                {stats.segmentDist
                  ? Object.keys(stats.segmentDist)
                      .slice(0, 2)
                      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                      .join(', ')
                  : 'N/A'}
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Loading State */}
      {loading && (
        <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <Loader size={24} className="text-indigo-500" />
          </motion.div>
          <p className="text-text-muted">Loading insights...</p>
        </motion.div>
      )}

      {/* Error State */}
      {error && !loading && (
        <motion.div
          className="card-elevated border-red-300 bg-red-50 p-6 flex items-start gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-red-600 font-medium">{error}</p>
          </div>
        </motion.div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredInsights.length === 0 && (
        <motion.div
          className="text-center py-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {insights.length > 0 ? (
            <div className="space-y-4">
              <p className="text-text-muted mb-4">No insights match the selected filters — try resetting filters</p>
              <motion.button
                onClick={() => {
                  setSentimentFilter('all')
                  setSeverityFilter('all')
                }}
                className="px-4 py-2 bg-indigo-500 text-white text-sm font-medium rounded hover:bg-indigo-600 transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Reset Filters
              </motion.button>
            </div>
          ) : (
            <p className="text-text-muted">No insights found for this theme</p>
          )}
        </motion.div>
      )}

      {/* Content Layout */}
      {!loading && !error && filteredInsights.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Insights */}
          <div className="lg:col-span-2 space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-4">
              <div>
                <p className="text-xs text-text-muted mb-2">Severity</p>
                <div className="flex gap-2">
                  {['all', '1-2', '3', '4-5'].map((sev) => (
                    <motion.button
                      key={sev}
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-all ${
                        severityFilter === sev
                          ? 'bg-indigo-500 text-white'
                          : 'bg-bg-surface border border-border text-text-muted hover:border-accent'
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {sev === 'all' ? 'All' : sev}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-text-muted mb-2">Sentiment</p>
                <div className="flex gap-2">
                  {['all', 'positive', 'neutral', 'negative'].map((sent) => (
                    <motion.button
                      key={sent}
                      onClick={() => setSentimentFilter(sent)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-all ${
                        sentimentFilter === sent
                          ? 'bg-indigo-500 text-white'
                          : 'bg-bg-surface border border-border text-text-muted hover:border-accent'
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {sent.charAt(0).toUpperCase() + sent.slice(1)}
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>

            {/* Insight Cards */}
            <motion.div
              className="space-y-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {filteredInsights.map((insight, idx) => (
                <InsightCard key={idx} insight={insight} index={idx} />
              ))}
            </motion.div>
          </div>

          {/* Right Column: Analysis */}
          <div className="space-y-4">
            {/* Severity Distribution */}
            <motion.div
              className="card-elevated p-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h3 className="text-sm font-bold text-text-primary mb-4">Severity Distribution</h3>
              {stats.severityDist && (
                <div className="space-y-2">
                  {[5, 4, 3, 2, 1].map((sev) => {
                    const count = stats.severityDist[sev] || 0
                    const percent = (count / (stats.frequency || 1)) * 100
                    const colors = {
                      5: 'bg-red-500',
                      4: 'bg-orange-500',
                      3: 'bg-yellow-500',
                      2: 'bg-lime-500',
                      1: 'bg-green-500',
                    }
                    return (
                      <div key={sev} className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-indigo-50 rounded-full overflow-hidden">
                          <motion.div
                            className={`h-full ${colors[sev]}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${percent}%` }}
                            transition={{ duration: 0.6, delay: sev * 0.1 }}
                          />
                        </div>
                        <span className="text-xs text-text-muted w-6 text-right">{count}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </motion.div>

            {/* Sentiment Breakdown */}
            <motion.div
              className="card-elevated p-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h3 className="text-sm font-bold text-text-primary mb-4">Sentiment Breakdown</h3>
              {stats.sentimentDist && (
                <div className="space-y-3">
                  {[
                    { key: 'positive', color: 'bg-green-500', label: 'Positive' },
                    { key: 'neutral', color: 'bg-yellow-500', label: 'Neutral' },
                    { key: 'negative', color: 'bg-red-500', label: 'Negative' },
                  ].map((item) => {
                    const count = stats.sentimentDist[item.key] || 0
                    const percent = (count / (stats.frequency || 1)) * 100
                    return (
                      <div key={item.key} className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
                        <span className="text-xs flex-1 text-text-muted">{item.label}</span>
                        <span className="text-xs font-semibold text-text-primary">{percent.toFixed(0)}%</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </motion.div>

            {/* Segment Breakdown */}
            <motion.div
              className="card-elevated p-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h3 className="text-sm font-bold text-text-primary mb-4">Segment Breakdown</h3>
              {stats.segmentDist && (
                <div className="space-y-2">
                  {Object.entries(stats.segmentDist).map(([segment, count]) => (
                    <div key={segment} className="flex items-center justify-between text-sm">
                      <span className="text-text-muted capitalize">{segment}</span>
                      <span className="font-semibold text-text-primary">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </div>
  )

  return <Layout main={mainContent} sidebar={null} />
}
