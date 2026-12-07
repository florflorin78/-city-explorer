const API_URL = 'http://localhost:3000/api/auth'

// trimite email si parola pe ruta data
async function trimite(cale, email, parola) {
  const response = await fetch(`${API_URL}/${cale}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })

  // corpul se citeste inainte de ok, mesajul de eroare e chiar in el
  const corp = await response.json()

  if (!response.ok) {
    throw new Error(corp.eroare)
  }

  return corp
}

export function inregistrare(email, parola) {
  return trimite('inregistrare', email, parola)
}

export function autentificare(email, parola) {
  return trimite('autentificare', email, parola)
}
