import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Lightbulb, Loader, AlertCircle, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { generateBrief } from '../lib/api'

export default function RoadmapBrief() {
  const [brief, setBrief] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [segment, setSegment] = useState('all') // 'all', 'enterprise', 'smb', 'free'

  const fetchBrief = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await generateBrief(segment !== 'all' ? segment : undefined)
      setBrief(response.brief || '')
      setIsExpanded(true)
      toast.success('Brief generated!')
    } catch (err) {
      console.error('Brief error:', err)
      setError(err.response?.data?.detail || 'Could not generate brief. Try again in a few minutes.')
      toast.error('Failed to generate brief')
    } finally {
      setLoading(false)
    }
  }

  if (!brief && !loading && !error) {
    // Initial state - show button only
    return (
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Segment Selector */}
        <div className="flex flex-wrap gap-2 items-center">
          <p className="text-xs text-text-muted font-semibold">Segment:</p>
          {['all', 'enterprise', 'smb', 'free'].map((seg) => (
            <motion.button
              key={seg}
              onClick={() => setSegment(seg)}
              className={`
                px-3 py-1 text-xs font-medium rounded transition-all
                ${segment === seg
                  ? 'bg-indigo-500 text-white'
                  : 'bg-bg-primary border border-border text-text-muted hover:border-accent'
                }
              `}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {seg === 'all' ? 'All' : seg.charAt(0).toUpperCase() + seg.slice(1)}
            </motion.button>
          ))}
        </div>

        {/* Generate Button */}
        <motion.button
          onClick={fetchBrief}
          disabled={loading}
          className="w-full card-elevated bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-4 border border-indigo-500/30 hover:border-indigo-400/60 disabled:opacity-50 transition-all text-left flex items-center justify-between"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <div className="flex items-center gap-3">
            <Lightbulb className="text-indigo-600 flex-shrink-0" size={20} />
            <span className="text-sm font-semibold text-text-primary">Generate Product Roadmap Brief</span>
          </div>
          <ChevronDown size={18} className="text-text-muted" />
        </motion.button>
      </motion.div>
    )
  }

  if (error) {
    return (
      <motion.div
        className="card-elevated border-yellow-400/40 bg-yellow-50 p-4 flex items-start gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <AlertCircle size={18} className="text-yellow-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm text-yellow-700 font-medium">{error}</p>
          <button
            onClick={fetchBrief}
            disabled={loading}
            className="text-xs text-yellow-600 hover:text-yellow-700 mt-2 disabled:opacity-50"
          >
            {loading ? 'Generating...' : 'Try again'}
          </button>
        </div>
      </motion.div>
    )
  }

  if (loading) {
    return (
      <motion.div
        className="card-elevated p-6 flex items-center gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }}>
          <Loader size={20} className="text-indigo-500" />
        </motion.div>
        <span className="text-text-muted text-sm">Generating roadmap brief...</span>
      </motion.div>
    )
  }

  // If brief exists but not expanded, show the button again
  if (brief && !isExpanded) {
    return (
      <motion.button
        onClick={() => setIsExpanded(true)}
        disabled={loading}
        className="w-full card-elevated bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-4 border border-indigo-500/30 hover:border-indigo-400/60 disabled:opacity-50 transition-all text-left flex items-center justify-between"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-center gap-3">
          <Lightbulb className="text-indigo-600 flex-shrink-0" size={20} />
          <span className="text-sm font-semibold text-text-primary">Show Product Roadmap Brief</span>
        </div>
        <ChevronDown size={18} className="text-text-muted" />
      </motion.button>
    )
  }

  if (brief && isExpanded) {
    return (
      <motion.div
        className="card-elevated bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-6 border border-indigo-500/30"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-start gap-3">
          <Lightbulb className="text-indigo-600 flex-shrink-0 mt-1" size={20} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-text-primary">Product Roadmap Brief</h3>
              <button
                onClick={() => setIsExpanded(false)}
                className="text-xs text-text-muted hover:text-text-primary transition-colors"
              >
                Hide
              </button>
            </div>
            <p className="text-sm text-text-muted leading-relaxed whitespace-pre-wrap">
              {brief}
            </p>
          </div>
        </div>
      </motion.div>
    )
  }

  return null
}
