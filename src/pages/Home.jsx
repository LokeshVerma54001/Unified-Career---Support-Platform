import { Link } from 'react-router-dom'
import { FileText, Video, HelpCircle, Sparkles, TrendingUp, Users } from 'lucide-react'

const Home = () => {
  const features = [
    {
      icon: FileText,
      title: 'Resume Analysis',
      description: 'Upload your resume and get AI-powered personalized feedback to improve your chances of landing your dream job.',
      link: '/resume-analysis',
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: Video,
      title: 'Interview Assistant',
      description: 'Practice interviews with AI that asks dynamic questions based on your resume and provides real-time feedback.',
      link: '/interview-assistant',
      color: 'from-purple-500 to-purple-600',
    },
    {
      icon: HelpCircle,
      title: 'Support System',
      description: 'Get instant answers to your queries with intelligent routing to the right department for quick resolution.',
      link: '/support',
      color: 'from-green-500 to-green-600',
    },
  ]

  const stats = [
    { icon: Users, value: '10K+', label: 'Active Users' },
    { icon: TrendingUp, value: '95%', label: 'Success Rate' },
    { icon: Sparkles, value: '50K+', label: 'Resumes Analyzed' },
  ]



  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white py-20 overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center animate-fade-in">
            <div className="inline-block mb-4 animate-bounce-slow">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-xl rounded-full flex items-center justify-center mx-auto shadow-2xl hover-glow">
                <Sparkles className="text-white animate-pulse-slow" size={40} />
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 animate-slide-up">
              Unified Career & Support Platform
            </h1>
            <p className="text-xl md:text-2xl text-primary-100 mb-8 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              Elevate your career with AI-powered resume analysis, interview practice, and intelligent support
            </p>
            <div className="flex flex-wrap justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.4s' }}>
              <Link to="/resume-analysis" className="btn-primary bg-white text-primary-700 hover:bg-gray-100 shadow-xl hover:shadow-2xl relative overflow-hidden group">
                <span className="relative z-10">Get Started</span>
              </Link>
              <Link to="/support" className="btn-secondary bg-primary-500/80 hover:bg-primary-400 text-white backdrop-blur-xl border border-white/30 shadow-lg hover:shadow-xl">
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white relative">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon
              return (
                <div 
                  key={index} 
                  className="text-center group animate-slide-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full mb-4 shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Icon className="text-primary-600 group-hover:text-primary-700" size={36} />
                  </div>
                  <div className="text-5xl font-bold gradient-text mb-2 group-hover:scale-110 transition-transform inline-block">{stat.value}</div>
                  <div className="text-gray-600 font-medium">{stat.label}</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white relative overflow-hidden">
        <div className="absolute inset-0 gradient-mesh opacity-50"></div>
        <div className="container mx-auto px-4 relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-center mb-4 gradient-text animate-slide-up">
            Everything You Need to Succeed
          </h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto text-lg animate-slide-up" style={{ animationDelay: '0.1s' }}>
            Our platform combines cutting-edge AI technology with user-friendly design to help you excel in your career journey.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div 
                  key={index} 
                  className="card-hover group animate-slide-up relative overflow-hidden"
                  style={{ animationDelay: `${index * 0.15}s` }}
                >
                  {/* Gradient overlay on hover */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-5 transition-opacity duration-200 ease-out`}></div>
                  
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-6 shadow-xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-200 ease-out hover-glow`}>
                    <Icon className="text-white group-hover:animate-pulse" size={32} />
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-gray-800 group-hover:text-primary-600 transition-colors duration-200">{feature.title}</h3>
                  <p className="text-gray-600 mb-6 leading-relaxed">{feature.description}</p>
                  <Link
                    to={feature.link}
                    className="inline-flex items-center text-primary-600 font-semibold hover:text-primary-700 group-hover:translate-x-2 transition-all duration-200 ease-out"
                  >
                    Try it now
                    <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200 ease-out" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 text-white overflow-hidden">
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}
        ></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <div className="animate-fade-in">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 animate-slide-up">Ready to Transform Your Career?</h2>
            <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '0.2s' }}>
              Join thousands of professionals who are already using UCSP to advance their careers.
            </p>
            <Link 
              to="/resume-analysis" 
              className="inline-block btn-primary bg-white text-primary-700 hover:bg-gray-100 text-lg px-8 py-4 shadow-2xl hover:shadow-3xl animate-slide-up"
              style={{ animationDelay: '0.4s' }}
            >
              Start Your Journey
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home

