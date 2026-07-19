/**
 * Segment definitions with colors
 */
export const SEGMENTS = {
  enterprise: {
    id: 'enterprise',
    label: 'Enterprise',
    color: '#7C3AED',
    bgColor: '#7C3AED20',
  },
  smb: {
    id: 'smb',
    label: 'SMB',
    color: '#2563EB',
    bgColor: '#2563EB20',
  },
  free: {
    id: 'free',
    label: 'Free',
    color: '#0D9488',
    bgColor: '#0D948820',
  },
}

/**
 * Common themes
 */
export const THEMES = [
  'Onboarding',
  'Search Quality',
  'Collaboration',
  'Data Export',
  'Pricing Confusion',
  'Performance',
  'Documentation',
  'Support',
  'Integration',
  'Security',
]

/**
 * Severity levels with colors
 */
export const SEVERITY_LEVELS = {
  1: { label: 'Low', color: '#22C55E' },
  2: { label: 'Medium', color: '#84CC16' },
  3: { label: 'High', color: '#EAB308' },
  4: { label: 'Very High', color: '#F97316' },
  5: { label: 'Critical', color: '#EF4444' },
}

/**
 * API Base URL
 */
export const API_BASE_URL = '/api'

/**
 * Sort options
 */
export const SORT_OPTIONS = {
  impact_score: 'Impact Score',
  frequency: 'Frequency',
  severity: 'Severity',
  newest: 'Newest',
}

/**
 * Source types
 */
export const SOURCE_TYPES = {
  transcript: 'Transcript',
  ticket: 'Ticket',
  survey: 'Survey',
}

/**
 * Sentiment types
 */
export const SENTIMENTS = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
}
