import React, { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

export default function ExpandableText({ text, maxLength = 150 }) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (!text || text.length <= maxLength) {
    return (
      <p className="text-text-primary leading-relaxed">{text}</p>
    )
  }


  return (
    <div className="space-y-2">
      <p className="text-text-primary leading-relaxed">
        {isExpanded ? text : `${text.substring(0, maxLength)}...`}
      </p>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700
                   font-medium transition-colors"
      >
        {isExpanded ? (
          <>
            <span>Show Less</span>
            <ChevronUp size={16} />
          </>
        ) : (
          <>
            <span>Show More</span>
            <ChevronDown size={16} />
          </>
        )}
      </button>
    </div>
  )
}
