import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'

const createToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )

// REGISTER
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body || {}

    if (!name || !email || !password)
      return res.status(400).json({ error: 'All fields required' })

    const strong =
      password.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /\d/.test(password)

    if (!strong)
      return res.status(400).json({
        error: 'Weak password',
      })

    const exists = await User.findOne({ email: email.toLowerCase() })
    if (exists)
      return res.status(409).json({ error: 'Email already registered' })

    const passwordHash = await bcrypt.hash(password, 10)

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase(),
      passwordHash,
      role: '',
    })

    const token = createToken(user)

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ error: 'Email already registered' })

    console.error(err)
    res.status(500).json({ error: 'Registration failed' })
  }
}

// LOGIN
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {}

    const user = await User.findOne({ email: email?.toLowerCase() })
    if (!user)
      return res.status(401).json({ error: 'Invalid credentials' })

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid)
      return res.status(401).json({ error: 'Invalid credentials' })

    const token = createToken(user)

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Login failed' })
  }
}