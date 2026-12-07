import jwt from 'jsonwebtoken'

// middleware pentru rutele care cer cont
export function cereToken(req, res, next) {
  const antet = req.headers.authorization ?? ''

  if (!antet.startsWith('Bearer ')) {
    return res.status(401).json({ eroare: 'Lipsește tokenul.' })
  }

  // slice(7) taie "Bearer " si ramane doar tokenul
  try {
    req.utilizator = jwt.verify(antet.slice(7), process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ eroare: 'Token invalid sau expirat.' })
  }

  next()
}
