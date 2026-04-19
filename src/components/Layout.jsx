import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FileText, Video, HelpCircle, Home, X, Menu, Info } from 'lucide-react'
import { useAuth } from "../context/AuthContext.jsx"
import { useNavigate } from "react-router-dom"

const Layout = ({ children }) => {
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const isActive = (path) => location.pathname === path

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/resume-analysis', label: 'Resume Analysis', icon: FileText },
    { path: '/interview-assistant', label: 'Interview Assistant', icon: Video },
    { path: '/support', label: 'Support', icon: HelpCircle },
    { path: '/about', label: 'About', icon: Info },
  ]

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])

  // Prevent body scroll when mobile menu is open (but allow menu to scroll)
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.width = '100%'
    } else {
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.width = ''
    }
    return () => {
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.width = ''
    }
  }, [isMobileMenuOpen])

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }


  const { user, loading } = useAuth()

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/95 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-11 h-11 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center group-hover:from-primary-600 group-hover:to-primary-700 transition-all duration-200 shadow-sm">
                <span className="text-white font-bold text-lg">U</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-gray-900 block leading-tight">UCSP</span>
                <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Career Platform</span>
              </div>
            </Link>
            
            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-0.5">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg transition-all duration-200 font-medium text-sm relative ${
                      isActive(item.path)
                        ? 'text-primary-600'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Icon size={17} className={isActive(item.path) ? 'text-primary-600' : ''} />
                    <span>{item.label}</span>
                    {isActive(item.path) && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-primary-600 rounded-full"></div>
                    )}
                  </Link>
                )
              })}
            </nav>

            {/* Auth Buttons */}
            {!user &&
            <div className="hidden md:flex items-center space-x-4">
              <Link
                to="/login"
                className="text-gray-700 font-medium text-sm hover:text-gray-900 transition-colors duration-200"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2.5 bg-primary-600 text-white font-semibold text-sm rounded-lg hover:bg-primary-700 transition-all duration-200 shadow-sm hover:shadow"
              >
                Sign Up
              </Link>
            </div>
            }

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={toggleMobileMenu}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu - Outside header for proper z-index */}
      {isMobileMenuOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9998] md:hidden animate-fade-in"
            onClick={closeMobileMenu}
          />
          
          {/* Mobile Menu Panel */}
          <div className="fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-white shadow-2xl z-[9999] md:hidden animate-slide-in-right overflow-y-auto overscroll-contain">
            <div className="p-6 pb-8">
              {/* Mobile Menu Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-xl">U</span>
                  </div>
                  <span className="text-2xl font-bold text-gray-800">UCSP</span>
                </div>
                <button
                  onClick={closeMobileMenu}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Mobile Navigation */}
              <nav className="space-y-2 mb-6">
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={closeMobileMenu}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 relative group ${
                        isActive(item.path)
                          ? 'bg-primary-100 text-primary-700 shadow-md'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-primary-600'
                      }`}
                    >
                      <Icon size={22} className={isActive(item.path) ? 'animate-pulse-slow' : ''} />
                      <span className="font-medium text-lg">{item.label}</span>
                      {isActive(item.path) && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-600 rounded-r-full" />
                      )}
                    </Link>
                  )
                })}
              </nav>

              {/* Mobile Auth Buttons */}
              {!user &&
              <div className="space-y-3 pt-6 border-t border-gray-200">
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  className="block w-full px-4 py-3 text-center text-gray-700 font-semibold hover:bg-gray-100 rounded-xl transition-all duration-200"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={closeMobileMenu}
                  className="block w-full btn-primary text-center"
                >
                  Sign Up
                </Link>
              </div>
              }
            </div>
          </div>
        </>
      )}

      <main className="flex-grow">
        {children}
      </main>

      <footer className="bg-gray-800 text-white py-8 mt-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-4">UCSP</h3>
              <p className="text-gray-400">
                Unified Career and Support Platform - Your all-in-one solution for career growth and support.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/about" className="hover:text-white transition-colors">About</Link></li>
                <li><Link to="/resume-analysis" className="hover:text-white transition-colors">Resume Analysis</Link></li>
                <li><Link to="/interview-assistant" className="hover:text-white transition-colors">Interview Assistant</Link></li>
                <li><Link to="/support" className="hover:text-white transition-colors">Support</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <p className="text-gray-400">
                Need help? Visit our support page or contact us directly.
              </p>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 UCSP. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout

