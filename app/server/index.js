import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import { jurnal } from './jurnal.js'
import statistici from './rute/statistici.js'
import jurnalRuta from './rute/jurnal.js'
import auth from './rute/auth.js'
import { cereToken } from './autentificare.js'

const app = express()

app.use((req, res, next) => { console.log(req.method, req.originalUrl); next() })

app.use(jurnal)
app.use(cors())
app.use(express.json())

app.use('/api/auth', auth)

// id trebuie string si vizitat boolean, mysql le da ca numar si 0/1
function formateaza(d) {
  return { ...d, id: String(d.id), vizitat: Boolean(d.vizitat) }
}

// ruta de ecou pentru fisa
app.all('/api/ecou/:id', (req, res) => {
  res.json({ params: req.params, query: req.query, body: req.body })
})

// cautare dupa oras (la ex 5)
app.get('/api/destinatii/caut', async (req, res) => {
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE oras = ?',
    [req.query.oras],
  )

  res.json(randuri.map(formateaza))
})

app.get('/api/destinatii', async (req, res) => {
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii ORDER BY id',
  )

  res.json(randuri.map(formateaza))
})

app.post('/api/destinatii', cereToken, async (req, res) => {
  const { oras, tara, zile } = req.body

  // validare si pe server
  if (
    typeof oras !== 'string' || oras.trim() === '' ||
    typeof tara !== 'string' || tara.trim() === '' ||
    !Number.isInteger(zile) || zile < 1 || zile > 30
  ) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'INSERT INTO destinatii (oras, tara, zile, vizitat) VALUES (?, ?, ?, ?)',
    [oras.trim(), tara.trim(), zile, false],
  )

  res.status(201).json({
    id: String(rezultat.insertId),
    oras: oras.trim(),
    tara: tara.trim(),
    zile,
    vizitat: false,
  })
})

app.patch('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const { vizitat } = req.body

  if (typeof vizitat !== 'boolean') {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'UPDATE destinatii SET vizitat = ? WHERE id = ?',
    [vizitat, id],
  )

  // nu exista id-ul
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE id = ?',
    [id],
  )

  res.json(formateaza(randuri[0]))
})

app.delete('/api/destinatii/:id', cereToken, async (req, res) => {
  const [rezultat] = await pool.query('DELETE FROM destinatii WHERE id = ?', [
    Number(req.params.id),
  ])

  // DELETE pe un id care nu exista nu da eroare, dar nu sterge nimic
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  res.status(204).end()
})

app.use('/api/statistici', statistici)

app.use('/api/jurnal', jurnalRuta)

// eroarea se afiseaza in consola serverului
app.use((err, req, res, _next) => {
  console.error(err)
  res.status(500).json({ eroare: 'Eroare de server.' })
})

app.listen(process.env.PORT, () => {
  console.log(`API pornit pe http://localhost:${process.env.PORT}`)
})
