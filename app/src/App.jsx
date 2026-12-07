import { useEffect, useState } from 'react'
import { getDestinatii, patchVizitat, postDestinatie, stergeDestinatie } from './api/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import './App.css'

function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }
  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  const [sesiune, setSesiune] = useState(citesteSesiune)
  // mesaj separat pentru operatii, ca o eroare 401 sa nu goleasca lista
  const [mesaj, setMesaj] = useState(null)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  const [cautare, setCautare] = useState('')

  useEffect(() => {
    async function incarca() {
      try {
        setDestinatii(await getDestinatii())
      } catch (err) {
        setEroare(err.message)
      } finally {
        setIncarcare(false)
      }
    }

    incarca()
  }, [])

  async function handleToggle(id) {
    const curenta = destinatii.find((d) => d.id === id)

    try {
      const salvata = await patchVizitat(id, !curenta.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
      setMesaj(null)
    } catch (err) {
      setMesaj(explica(err))
    }
  }

  async function handleSterge(id) {
    try {
      await stergeDestinatie(id, sesiune.token)
      // scot cardul abia dupa ce serverul a confirmat
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      setMesaj(null)
    } catch (err) {
      setMesaj(explica(err))
    }
  }

  function handleIntrare(token, email) {
    const noua = { rol: 'utilizator', email, token }
    scrieSesiune(noua)
    setSesiune(noua)
    setMesaj(null)
  }

  function handleVizitator() {
    const noua = { rol: 'vizitator' }
    scrieSesiune(noua)
    setSesiune(noua)
    setMesaj(null)
  }

  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setMesaj(null)
  }

  async function handleAdd(destinatie) {
    setSeTrimite(true)

    try {
      const salvata = await postDestinatie(destinatie, sesiune.token)
      setDestinatii((curent) => [...curent, salvata])
      setMesaj(null)
      return salvata
    } catch (err) {
      setMesaj(explica(err))
      return null
    } finally {
      setSeTrimite(false)
    }
  }

  // dupa toate hook-urile, altfel se schimba ordinea lor
  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
  }

  const autentificat = sesiune.rol === 'utilizator'

  if (incarcare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <p className="stare">Se încarcă destinațiile...</p>
      </main>
    )
  }

  if (eroare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>
      </main>
    )
  }

  // rezumatul se calculeaza pe toate destinatiile, nu doar pe cele filtrate
  const nevizitate = getNevizitate(destinatii)

  const text = cautare.trim().toLowerCase()
  const afisate = destinatii.filter(
    (d) =>
      d.oras.toLowerCase().includes(text) ||
      d.tara.toLowerCase().includes(text),
  )

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      {mesaj && <p className="eroare">{mesaj}</p>}
      <Rezumat
        total={destinatii.length}
        nevizitate={nevizitate.length}
        zile={totalZile(nevizitate)}
      />
      {autentificat ? (
        <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      ) : (
        <p className="doar-citire">
          Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.
        </p>
      )}
      <Cautare valoare={cautare} onChange={setCautare} />
      <PanouStatistici />

      {destinatii.length === 0 && (
        <p className="gol">Nu există nicio destinație. Adaugă prima din formular.</p>
      )}
      {destinatii.length > 0 && afisate.length === 0 && (
        <p className="gol">Niciun rezultat pentru „{cautare.trim()}”.</p>
      )}
      {afisate.length > 0 && (
        <ListaDestinatii
          destinatii={afisate}
          onToggle={handleToggle}
          onSterge={handleSterge}
          autentificat={autentificat}
        />
      )}
    </main>
  )
}
