import { Link } from 'react-router-dom'
import { Target, Users, Award, Lightbulb, Rocket, Heart, CheckCircle, ArrowRight } from 'lucide-react'

const About = () => {
  const values = [
    {
      icon: Target,
      title: 'Mission-Driven',
      description: 'Empowering individuals to achieve their career goals through innovative AI technology.',
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: Heart,
      title: 'User-Centric',
      description: 'Every feature is designed with our users\' success and satisfaction in mind.',
      color: 'from-pink-500 to-pink-600',
    },
    {
      icon: Lightbulb,
      title: 'Innovation',
      description: 'Constantly evolving to provide cutting-edge solutions for career development.',
      color: 'from-yellow-500 to-yellow-600',
    },
    {
      icon: Award,
      title: 'Excellence',
      description: 'Committed to delivering the highest quality tools and services.',
      color: 'from-purple-500 to-purple-600',
    },
  ]

  const features = [
    'AI-powered resume analysis with personalized feedback',
    'Interactive interview practice with dynamic questions',
    'Intelligent support system with smart routing',
    'Real-time feedback and improvement suggestions',
    'Secure and privacy-focused platform',
    'Accessible from any device, anywhere',
  ]

  const stats = [
    { icon: Users, value: '10K+', label: 'Active Users', description: 'Growing community of professionals' },
    { icon: Award, value: '95%', label: 'Success Rate', description: 'Users see improvement in their careers' },
    { icon: Rocket, value: '50K+', label: 'Resumes Analyzed', description: 'AI-powered insights delivered' },
    { icon: CheckCircle, value: '24/7', label: 'Support', description: 'Always here to help you succeed' },
  ]

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white py-20 overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        </div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center animate-slide-up">
            <div className="inline-block mb-4">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-xl rounded-full flex items-center justify-center mx-auto shadow-2xl animate-float">
                <Rocket className="text-white" size={40} />
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              About UCSP
            </h1>
            <p className="text-xl md:text-2xl text-primary-100 mb-8 max-w-3xl mx-auto">
              Empowering careers through AI-powered tools and intelligent support
            </p>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto animate-slide-up">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
                Our Mission
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed">
                At UCSP, we believe that everyone deserves the opportunity to build a successful career. 
                Our mission is to democratize access to professional development tools by leveraging 
                cutting-edge AI technology to provide personalized guidance, practice opportunities, 
                and support that helps individuals achieve their career aspirations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white relative overflow-hidden">
        <div className="absolute inset-0 gradient-mesh opacity-50"></div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-12 animate-slide-up">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
              Our Values
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              The principles that guide everything we do
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => {
              const Icon = value.icon
              return (
                <div
                  key={index}
                  className="card-hover group animate-slide-up relative overflow-hidden"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className={`w-16 h-16 bg-gradient-to-br ${value.color} rounded-2xl flex items-center justify-center mb-6 shadow-xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-200 ease-bounce hover-glow`}>
                    <Icon className="text-white" size={32} />
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-gray-800 group-hover:text-primary-600 transition-colors duration-200">
                    {value.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {value.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* What We Offer Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 animate-slide-up">
              <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
                What We Offer
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Comprehensive tools to accelerate your career journey
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start space-x-4 p-6 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all duration-200 animate-slide-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex-shrink-0 w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="text-primary-600" size={20} />
                  </div>
                  <p className="text-gray-700 font-medium text-lg">{feature}</p>
                </div>
              ))}
            </div>

            <div className="text-center animate-slide-up" style={{ animationDelay: '0.3s' }}>
              <Link
                to="/resume-analysis"
                className="btn-primary inline-flex items-center space-x-2"
              >
                <span>Get Started</span>
                <ArrowRight size={20} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gradient-to-br from-primary-50 to-primary-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 animate-slide-up">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
              Our Impact
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Numbers that reflect our commitment to your success
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon
              return (
                <div
                  key={index}
                  className="text-center group animate-slide-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full mb-4 shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-200">
                    <Icon className="text-primary-600 group-hover:text-primary-700" size={36} />
                  </div>
                  <div className="text-5xl font-bold gradient-text mb-2 group-hover:scale-110 transition-transform inline-block">
                    {stat.value}
                  </div>
                  <div className="text-gray-700 font-semibold text-lg mb-1">{stat.label}</div>
                  <div className="text-gray-600 text-sm">{stat.description}</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="card shadow-2xl animate-slide-up">
              <h2 className="text-3xl md:text-4xl font-bold mb-6 gradient-text text-center">
                Our Story
              </h2>
              <div className="space-y-6 text-gray-700 leading-relaxed text-lg">
                <p>
                  UCSP was born from a simple observation: career development tools were either too expensive, 
                  too generic, or too complex. We set out to change that by creating a unified platform that 
                  combines the power of artificial intelligence with an intuitive, user-friendly interface.
                </p>
                <p>
                  Our team of developers, career coaches, and AI specialists work tirelessly to ensure that 
                  every feature we build serves one purpose: helping you succeed. Whether you're a recent 
                  graduate entering the job market or a seasoned professional looking to advance, UCSP 
                  provides the tools and support you need.
                </p>
                <p>
                  We're constantly innovating, learning from our users, and improving our platform. Your 
                  success is our success, and we're committed to being your partner in career growth.
                </p>
              </div>
            </div>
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
          <div className="max-w-3xl mx-auto animate-fade-in">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 animate-slide-up">
              Ready to Transform Your Career?
            </h2>
            <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '0.2s' }}>
              Join thousands of professionals who are already using UCSP to advance their careers.
            </p>
            <div className="flex flex-wrap justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.4s' }}>
              <Link
                to="/resume-analysis"
                className="btn-primary bg-white text-primary-700 hover:bg-gray-100 shadow-xl hover:shadow-2xl"
              >
                Get Started
              </Link>
              <Link
                to="/support"
                className="btn-secondary bg-primary-500/80 hover:bg-primary-400 text-white backdrop-blur-xl border border-white/30"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default About

