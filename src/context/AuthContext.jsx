import { createContext, useContext, useEffect, useState } from "react"

export const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null) // ✅ ADD THIS
  const [loading, setLoading] = useState(true)

  const backendUrl = "http://localhost:4000"

  useEffect(() => {
    const storedToken = localStorage.getItem("token")
    const storedUser = localStorage.getItem("user")

    if (storedToken && storedUser) {
      try {
        setUser(JSON.parse(storedUser))
        setToken(storedToken) // ✅ SET TOKEN
      } catch {
        localStorage.clear()
      }
    }

    setLoading(false)
  }, [])

  const login = (userData, tokenData) => {
    localStorage.setItem("user", JSON.stringify(userData))
    localStorage.setItem("token", tokenData)

    setUser(userData)
    setToken(tokenData)
  }

  const logout = () => {
    localStorage.clear()
    setUser(null)
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, backendUrl, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)