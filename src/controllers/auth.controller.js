const User = require('./../models/user.js')
const bcrypt = require('bcryptjs')
const generateToken = require('./../utils/jwt.js')

exports.register = async (req, res) => {
  const {
    fullname,
    phone,
    status,
    username,
    email,
    password
  } = req.body

  // cek email
  const emailExist = await User.findOne({ email })
  if (emailExist) {
    return res.status(400).json({ message: 'Email sudah digunakan' })
  }

  // cek username
  const usernameExist = await User.findOne({ username })
  if (usernameExist) {
    return res.status(400).json({ message: 'Username sudah digunakan' })
  }

  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await User.create({
    fullname,
    phone,
    status,
    username,
    email,
    password: hashedPassword,
    role: 'penulis' // AUTO
  })

  res.status(201).json({
    message: 'Registrasi berhasil',
    user: {
      id: user._id,
      fullname: user.fullname,
      username: user.username,
      role: user.role
    }
  })
}


exports.login = async (req, res) => {
  const { email, password } = req.body

  const user = await User.findOne({ email })
  if (!user) {
    return res.status(401).json({ message: 'Email atau password salah' })
  }

  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    return res.status(401).json({ message: 'Email atau password salah' })
  }

  const token = generateToken({
    id: user._id,
    fullname: user.fullname,
    role: user.role
  })

  res.json({
    message: 'Login berhasil',
    token,
    user: {
      id: user._id,
      fullname: user.fullname,
      role: user.role
    }
  })
}

