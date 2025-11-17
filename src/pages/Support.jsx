import { useState } from 'react'
import { Send, MessageSquare, Search, CheckCircle, Clock, AlertCircle, HelpCircle } from 'lucide-react'

const Support = () => {
  const [query, setQuery] = useState('')
  const [submittedQueries, setSubmittedQueries] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const categories = [
    { id: 'technical', label: 'Technical Support', icon: '🔧' },
    { id: 'billing', label: 'Billing & Payments', icon: '💳' },
    { id: 'account', label: 'Account Issues', icon: '👤' },
    { id: 'feature', label: 'Feature Request', icon: '✨' },
    { id: 'bug', label: 'Bug Report', icon: '🐛' },
    { id: 'general', label: 'General Inquiry', icon: '💬' },
  ]

  const faqItems = [
    {
      question: 'How does the resume analysis work?',
      answer: 'Our AI analyzes your resume for structure, content, ATS compatibility, and provides personalized feedback to help you improve.',
      category: 'technical',
    },
    {
      question: 'Can I practice interviews multiple times?',
      answer: 'Yes! You can practice as many times as you want. Each session adapts to your responses and provides new questions.',
      category: 'feature',
    },
    {
      question: 'How do I update my account information?',
      answer: 'You can update your account information by going to your profile settings in the account section.',
      category: 'account',
    },
    {
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards, PayPal, and bank transfers. All payments are processed securely.',
      category: 'billing',
    },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!query.trim() || !selectedCategory) return

    setIsSubmitting(true)

    // Simulate API call for intelligent routing
    setTimeout(() => {
      const newQuery = {
        id: Date.now(),
        query: query,
        category: selectedCategory,
        status: 'routed',
        department: getDepartmentForCategory(selectedCategory),
        timestamp: new Date(),
        response: null,
      }

      // Simulate getting an auto-response
      setTimeout(() => {
        newQuery.status = 'answered'
        newQuery.response = generateAutoResponse(newQuery.query, newQuery.category)
        setSubmittedQueries(prev => prev.map(q => q.id === newQuery.id ? newQuery : q))
      }, 2000)

      setSubmittedQueries(prev => [newQuery, ...prev])
      setQuery('')
      setSelectedCategory('')
      setIsSubmitting(false)
    }, 1000)
  }

  const getDepartmentForCategory = (category) => {
    const departmentMap = {
      technical: 'Technical Support Team',
      billing: 'Billing Department',
      account: 'Account Management',
      feature: 'Product Team',
      bug: 'Development Team',
      general: 'Customer Support',
    }
    return departmentMap[category] || 'General Support'
  }

  const generateAutoResponse = (query, category) => {
    // Simulate intelligent auto-responses
    const responses = {
      technical: 'Thank you for your technical inquiry. Our technical support team has received your query and will respond within 24 hours. In the meantime, please check our FAQ section for common solutions.',
      billing: 'Your billing inquiry has been forwarded to our billing department. They typically respond within 1-2 business days. For urgent matters, please call our support line.',
      account: 'We\'ve received your account-related query. Our account management team will review your request and get back to you soon.',
      feature: 'Thank you for your feature request! Our product team reviews all suggestions and considers them for future updates.',
      bug: 'We appreciate you reporting this issue. Our development team will investigate and work on a fix. You\'ll receive updates via email.',
      general: 'Thank you for reaching out. Our support team will review your inquiry and respond as soon as possible.',
    }
    return responses[category] || responses.general
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'answered':
        return <CheckCircle className="text-green-500" size={20} />
      case 'routed':
        return <Clock className="text-yellow-500" size={20} />
      default:
        return <AlertCircle className="text-gray-500" size={20} />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'answered':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'routed':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 animate-fade-in">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-block mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center mx-auto shadow-lg animate-float">
              <HelpCircle className="text-white" size={32} />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">Support Center</h1>
          <p className="text-xl text-gray-600">
            Get instant answers to your queries with intelligent routing to the right department
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Query Submission */}
          <div className="lg:col-span-2 space-y-6">
            {/* Submit Query Form */}
            <div className="card animate-slide-up shadow-xl">
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <MessageSquare className="mr-3 text-primary-600 animate-pulse-slow" size={28} />
                Submit Your Query
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Select Category
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {categories.map((cat, index) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`p-4 rounded-lg border-2 transition-all duration-300 text-left hover:scale-105 active:scale-95 ${
                          selectedCategory === cat.id
                            ? 'border-primary-500 bg-primary-50 shadow-lg scale-105'
                            : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                        }`}
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <div className="text-2xl mb-1">{cat.icon}</div>
                        <div className="text-sm font-semibold text-gray-700">{cat.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Describe Your Issue or Question
                  </label>
                  <textarea
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Please provide details about your query, issue, or question..."
                    className="input-field h-32 resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={!query.trim() || !selectedCategory || isSubmitting}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send size={20} />
                      <span>Submit Query</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Query History */}
            <div className="card animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <h2 className="text-2xl font-bold mb-6">Your Queries</h2>
              
              {submittedQueries.length === 0 ? (
                <div className="text-center py-12 text-gray-500 animate-fade-in">
                  <MessageSquare className="mx-auto mb-4 text-gray-400 animate-pulse-slow" size={48} />
                  <p>No queries submitted yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {submittedQueries.map((item, index) => (
                    <div
                      key={item.id}
                      className={`border-2 rounded-lg p-6 shadow-md hover:shadow-lg transition-all duration-300 animate-slide-up ${getStatusColor(item.status)}`}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          {getStatusIcon(item.status)}
                          <div>
                            <div className="font-semibold capitalize">{item.status}</div>
                            <div className="text-sm opacity-75">
                              Routed to: {item.department}
                            </div>
                          </div>
                        </div>
                        <div className="text-sm opacity-75">
                          {item.timestamp.toLocaleString()}
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <div className="font-semibold mb-1">Your Query:</div>
                        <p className="opacity-90">{item.query}</p>
                      </div>

                      {item.response && (
                        <div className="mt-4 pt-4 border-t border-current border-opacity-20">
                          <div className="font-semibold mb-1">Response:</div>
                          <p className="opacity-90">{item.response}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* FAQ Section */}
          <div className="lg:col-span-1 animate-slide-in-right" style={{ animationDelay: '0.3s' }}>
            <div className="card sticky top-24 shadow-xl">
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <HelpCircle className="mr-3 text-primary-600 animate-pulse-slow" size={28} />
                FAQ
              </h2>

              <div className="space-y-4">
                {faqItems.map((item, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 hover:shadow-md transition-all duration-300 hover:scale-105 cursor-pointer animate-slide-up"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="font-semibold text-gray-800 mb-2">{item.question}</div>
                    <div className="text-sm text-gray-600">{item.answer}</div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-primary-50 rounded-lg border border-primary-200">
                <div className="font-semibold text-primary-900 mb-2">Need More Help?</div>
                <p className="text-sm text-primary-700">
                  Can't find what you're looking for? Submit a query and our intelligent system will route it to the right department.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Support

