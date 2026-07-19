import React from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Tag, AlertTriangle, Clock } from 'lucide-react'
import { formatNumber, severityColor } from '../utils/formatters'

export default function StatHeader({ stats = {} }) {
  const {
    total_insights = 0,
    total_themes = 0,
    avg_severity = 0,
    last_uploaded = null,
  } = stats

  const formatSeverityLevel = (num) => {
    const levels = { 1: 'Low', 2: 'Medium', 3: 'High', 4: 'Very High', 5: 'Critical' }
    return levels[Math.round(num)] || 'Unknown'
  }

  const formatLastUpload = (dateString) => {
    if (!dateString) return 'Never'
    const date = new Date(dateString)
    const now = new Date()
    const minutes = Math.floor((now - date) / 60000)
    
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  const statCards = [
    {
      label: 'Total Insights',
      value: formatNumber(total_insights),
      icon: TrendingUp,
      color: 'text-indigo-500',
    },
    {
      label: 'Themes Tracked',
      value: formatNumber(total_themes),
      icon: Tag,
      color: 'text-purple-500',
    },
    {
      label: 'Avg Severity',
      value: formatSeverityLevel(avg_severity),
      icon: AlertTriangle,
      color: `text-${severityColor(Math.round(avg_severity)).replace('#', '')}`,
      subtext: `${avg_severity.toFixed(1)}/5`,
    },
    {
      label: 'Last Upload',
      value: formatLastUpload(last_uploaded),
      icon: Clock,
      color: 'text-blue-500',
    },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
      },
    },
  }

  return (
    <motion.div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {statCards.map((card, idx) => {
        const Icon = card.icon
        return (
          <motion.div
            key={idx}
            className="card-elevated p-5 hover:border-accent hover:shadow-lg hover:shadow-indigo-500/20 transition-all duration-200 group cursor-default"
            variants={cardVariants}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-text-muted text-sm mb-2">{card.label}</p>
                <p className="text-2xl font-bold text-text-primary">{card.value}</p>
                {card.subtext && <p className="text-xs text-text-muted mt-1">{card.subtext}</p>}
              </div>
              <Icon className={`${card.color} opacity-60 group-hover:opacity-100 transition-opacity`} size={24} />
            </div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
