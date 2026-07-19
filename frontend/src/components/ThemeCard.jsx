import React from 'react'
import { motion } from 'framer-motion'
import { formatNumber, formatSeverity } from '../utils/formatters'

export default function ThemeCard({ theme = {}, rank = 0, onClick = () => { } }) {
  const {
    theme: themeName = 'Unknown',
    impact_score = 0,
    frequency = 0,
    avg_severity = 0,
    segments = [],
    sentiment = { positive: 0, neutral: 0, negative: 0 },
    top_quote = '',
  } = theme

  const maxScore = 100
  const scorePercent = Math.min((impact_score / maxScore) * 100, 100)

  const severityInfo = formatSeverity(Math.round(avg_severity))
  const totalSentiment = sentiment.positive + sentiment.neutral + sentiment.negative || 1
  const sentimentPercent = {
    positive: (sentiment.positive / totalSentiment) * 100,
    neutral: (sentiment.neutral / totalSentiment) * 100,
    negative: (sentiment.negative / totalSentiment) * 100,
  }

  const uniqueSegments = Array.from(new Set(segments))

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        delay: rank * 0.08,
      },
    },
  }

  const hoverVariants = {
    hover: {
      borderColor: '#6366F1',
      boxShadow: '0 20px 40px rgba(99, 102, 241, 0.2)',
      scale: 1.01,
    },
  }

  return (
    <motion.div
      className="card-elevated border-border hover:border-accent cursor-pointer transition-all duration-300"
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.4,
            delay: rank * 0.08,
          },
        },
        hover: {
          borderColor: '#6366F1',
          boxShadow: '0 20px 40px rgba(99, 102, 241, 0.2)',
          scale: 1.01,
        },
      }}
      initial="hidden"
      animate="visible"
      whileHover="hover"
      onClick={onClick}
    >
      <div className="p-5 space-y-4">
        {/* Header: Rank and Theme Name */}
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-bold">
            #{rank + 1}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-text-primary truncate">{themeName}</h3>
            <div className="mt-1 inline-block px-2 py-1 bg-indigo-100 text-indigo-600 text-xs font-semibold rounded">
              {impact_score.toFixed(0)}/100 Impact
            </div>
          </div>
        </div>

        {/* Impact Bar */}
        <div className="space-y-1">
          <div className="flex justify-between items-center text-xs text-text-muted">
            <span>Impact Progress</span>
            <span>{scorePercent.toFixed(0)}%</span>
          </div>
          <div className="h-2 bg-indigo-50 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-600"
              initial={{ width: 0 }}
              animate={{ width: `${scorePercent}%` }}
              transition={{ duration: 0.6, delay: rank * 0.08 + 0.2 }}
            />
          </div>
        </div>

        {/* Stats Row: Frequency, Severity, Sentiment */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Frequency */}
          <div className="px-3 py-1 bg-blue-100 text-blue-600 text-xs font-medium rounded-full">
            {formatNumber(frequency)} mentions
          </div>

          {/* Severity Dot + Label */}
          <div className="flex items-center gap-1">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: severityInfo.color }}
            ></div>
            <span className="text-xs text-text-muted">{severityInfo.label}</span>
          </div>

          {/* Sentiment Split */}
          <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-200 px-2 py-1 rounded text-xs text-indigo-600">
            <div className="flex gap-0.5 h-4">
              {sentimentPercent.positive > 0 && (
                <div
                  className="bg-green-500"
                  style={{ width: `${sentimentPercent.positive * 2}px` }}
                  title={`Positive: ${sentiment.positive}`}
                ></div>
              )}
              {sentimentPercent.neutral > 0 && (
                <div
                  className="bg-yellow-500"
                  style={{ width: `${sentimentPercent.neutral * 2}px` }}
                  title={`Neutral: ${sentiment.neutral}`}
                ></div>
              )}
              {sentimentPercent.negative > 0 && (
                <div
                  className="bg-red-500"
                  style={{ width: `${sentimentPercent.negative * 2}px` }}
                  title={`Negative: ${sentiment.negative}`}
                ></div>
              )}
            </div>
            <span className="ml-1">Sentiment</span>
          </div>
        </div>

        {/* Segment Pills */}
        {uniqueSegments.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {uniqueSegments.map((seg) => {
              const segmentColors = {
                enterprise: 'bg-enterprise/20 text-enterprise border border-enterprise/30',
                smb: 'bg-smb/20 text-smb border border-smb/30',
                free: 'bg-free/20 text-free border border-free/30',
              }
              return (
                <span
                  key={seg}
                  className={`segment-pill text-xs font-medium px-2 py-1 rounded ${segmentColors[seg] || 'bg-gray-100 text-gray-600'
                    }`}
                >
                  {seg.charAt(0).toUpperCase() + seg.slice(1)}
                </span>
              )
            })}
          </div>
        )}

        {/* Top Quote */}
        {top_quote && (
          <div className="mt-3 pt-3 border-t border-border/50">
            <p className="text-sm text-text-muted italic leading-snug line-clamp-2">
              "{top_quote}"
            </p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
