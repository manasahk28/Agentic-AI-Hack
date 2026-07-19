import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

export default function TrendChart({ trends = [] }) {
  const themeColors = {
    Onboarding: '#6366F1',
    'Search Quality': '#F59E0B',
    Collaboration: '#10B981',
    'Data Export': '#3B82F6',
    'Pricing Confusion': '#EF4444',
  }

  // Pivot trends data by date
  const chartData = useMemo(() => {
    if (!trends || trends.length === 0) return []

    const dateMap = {}
    trends.forEach((item) => {
      const date = item.date || new Date().toISOString().split('T')[0]
      if (!dateMap[date]) {
        dateMap[date] = { date: date.split('-').slice(1).join('/') }
      }
      dateMap[date][item.theme] = (dateMap[date][item.theme] || 0) + item.count
    })

    return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date))
  }, [trends])

  const themes = useMemo(() => {
    return Array.from(
      new Set(trends.map((t) => t.theme).filter(Boolean))
    ).slice(0, 5)
  }, [trends])

  if (!chartData || chartData.length === 0) {
    return (
      <motion.div
        className="card-elevated p-8 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <p className="text-text-muted">Trends will appear after insights are collected across multiple days</p>
      </motion.div>
    )
  }

  // If only one date, show a bar chart instead
  if (chartData.length === 1) {
    return (
      <motion.div
        className="card-elevated p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h3 className="text-lg font-bold text-text-primary mb-6">Theme Volume (Today)</h3>
        <div className="space-y-3">
          {themes.map((theme) => (
            <div key={theme} className="flex items-center gap-3">
              <div className="w-24 text-sm text-text-muted truncate">{theme}</div>
              <div className="flex-1 bg-bg-elevated rounded h-6 flex items-center px-2">
                <div
                  className="h-4 rounded"
                  style={{
                    width: `${Math.min((chartData[0][theme] || 0) / 2, 100)}%`,
                    backgroundColor: themeColors[theme] || '#6366F1',
                  }}
                ></div>
              </div>
              <div className="text-sm font-medium text-text-primary w-8 text-right">
                {chartData[0][theme] || 0}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className="card-elevated p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <h3 className="text-lg font-bold text-text-primary mb-6">Theme Trends</h3>

      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            {themes.map((theme) => (
              <linearGradient key={`grad-${theme}`} id={`gradient-${theme}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={themeColors[theme] || '#6366F1'} stopOpacity={0.8} />
                <stop offset="95%" stopColor={themeColors[theme] || '#6366F1'} stopOpacity={0.1} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#E0E7FF"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            stroke="#A5B4FC"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            stroke="#A5B4FC"
            style={{ fontSize: '12px' }}
          />
          <Tooltip
            contentStyle={{
              background: '#FFFFFF',
              border: '1px solid #C7D2FE',
              borderRadius: '8px',
              color: '#1E1B4B',
            }}
            labelStyle={{ color: '#1E1B4B' }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
          />
          {themes.map((theme) => (
            <Area
              key={theme}
              type="monotone"
              dataKey={theme}
              stroke={themeColors[theme] || '#6366F1'}
              fillOpacity={1}
              fill={`url(#gradient-${theme})`}
              stackId="1"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  )
}
