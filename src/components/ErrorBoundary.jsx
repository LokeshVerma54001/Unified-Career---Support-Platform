import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    // Log error but don't crash Chrome
    try {
      console.error('ErrorBoundary caught an error:', error, errorInfo)
    } catch (e) {
      // Ignore console errors
    }
  }

  render() {
    if (this.state.hasError) {
      // Fallback UI
      return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>Something went wrong</h2>
          <p>Please refresh the page</p>
          <button onClick={() => window.location.reload()}>Refresh</button>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
