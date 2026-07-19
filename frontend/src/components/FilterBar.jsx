import React from 'react'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

export default function FilterBar({
  activeSegment = 'all',
  onSegmentChange = () => {},
  activeSort = 'impact_score',
  onSortChange = () => {},
  themeCount = 0,
}) {
  const segments = [
    { id: 'all', label: 'All', color: 'text-text-primary' },
    { id: 'enterprise', label: 'Enterprise', color: 'text-enterprise' },
    { id: 'smb', label: 'SMB', color: 'text-smb' },
    { id: 'free', label: 'Free', color: 'text-free' },
  ]

  const sortOptions = [
    { id: 'impact_score', label: 'Impact Score' },
    { id: 'frequency', label: 'Frequency' },
    { id: 'severity', label: 'Severity' },
    { id: 'newest', label: 'Newest' },
  ]

  return (
    <motion.div
      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Segment Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
        {segments.map((seg) => (
          <motion.button
            key={seg.id}
            onClick={() => onSegmentChange(seg.id)}
            className={`
              px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap
              ${
                activeSegment === seg.id
                  ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                  : 'bg-bg-surface border border-border text-text-muted hover:border-accent'
              }
            `}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {seg.label}
          </motion.button>
        ))}
      </div>

      {/* Right side: Sort and count */}
      <div className="flex items-center gap-4">
        {/* Sort Dropdown */}
        <div className="relative">
          <select
            value={activeSort}
            onChange={(e) => onSortChange(e.target.value)}
            className="
              appearance-none
              px-4 py-2 pr-10
              bg-gradient-to-br from-indigo-50 to-indigo-100 border border-indigo-200 rounded-lg
              text-indigo-700 text-sm font-medium
              cursor-pointer
              hover:border-indigo-300 hover:bg-gradient-to-br hover:from-indigo-100 hover:to-indigo-200
              focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300/40
              transition-all
            "
          >
            {sortOptions.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-white text-indigo-700">
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted"
          />
        </div>

        {/* Theme Count */}
        <span className="text-sm text-text-muted whitespace-nowrap">
          Showing {themeCount} theme{themeCount !== 1 ? 's' : ''}
        </span>
      </div>
    </motion.div>
  )
}
