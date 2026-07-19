import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Menu, X, Home, BookOpen } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

export default function Layout({ main, sidebar }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex flex-col min-h-screen bg-bg-primary text-text-primary">
      {/* Fixed Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-bg-primary/95 backdrop-blur-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          {/* Logo and Tagline */}
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition">
            <div className="flex items-baseline">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                DiscoveryOS
              </h1>
            </div>
            <span className="text-sm text-text-muted hidden sm:inline">Customer insights platform</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                location.pathname === '/'
                  ? 'bg-indigo-500/20 text-indigo-500'
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-surface'
              }`}
            >
              <Home size={18} />
              <span className="text-sm font-medium">Dashboard</span>
            </Link>
            <Link
              to="/insights-library"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                location.pathname === '/insights-library'
                  ? 'bg-indigo-500/20 text-indigo-500'
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-surface'
              }`}
            >
              <BookOpen size={18} />
              <span className="text-sm font-medium">Insights Library</span>
            </Link>
          </div>

          {/* Live Indicator */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 text-xs text-text-muted">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live</span>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-bg-surface rounded transition"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex flex-1 pt-16">
        {/* Main Content */}
        <motion.main
          className="flex-1 overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {main}
        </motion.main>

        {/* Right Sidebar - Fixed on desktop, mobile modal */}
        {sidebar && (
          <motion.aside
            className={`
              fixed lg:relative lg:block
              top-0 right-0 bottom-0
              w-80 bg-bg-surface border-l border-border
              overflow-y-auto
              z-40 lg:z-auto
              transition-transform duration-300
              ${sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
              lg:pt-16 pt-16
            `}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Close button on mobile */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden absolute top-20 right-4 p-2 hover:bg-bg-elevated rounded transition"
            >
              <X size={20} />
            </button>

            {sidebar}
          </motion.aside>
        )}

        {/* Mobile overlay */}
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 bg-black/20 z-30 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </div>
  )
}
