import { useEffect, useState, type FormEvent } from 'react'
import './App.css'

type Gender = 'MALE' | 'FEMALE' | 'OTHER'

type User = {
  id: number
  first_name: string
  last_name: string
  email: string
  gender: Gender
  phone: string
}

type FormState = {
  first_name: string
  last_name: string
  email: string
  gender: Gender
  phone: string
}

const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const initialFormState: FormState = {
  first_name: '',
  last_name: '',
  email: '',
  gender: 'MALE',
  phone: '',
}

function App() {
  const [users, setUsers] = useState<User[]>([])
  const [formState, setFormState] = useState<FormState>(initialFormState)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadUsers() {
      setIsLoading(true)
      setErrorMessage(null)

      try {
        const response = await fetch(`${apiBase}/api/users`)

        if (!response.ok) {
          throw new Error(`Failed to load users (${response.status})`)
        }

        const payload: { data: User[] } = await response.json()

        if (!cancelled) {
          setUsers(payload.data)
        }
      } catch (loadError) {
        if (!cancelled) {
          setErrorMessage(
            loadError instanceof Error ? loadError.message : 'Failed to load users',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadUsers()

    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      const response = await fetch(`${apiBase}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formState),
      })

      const payload: { data?: User; error?: string } = await response.json()

      if (!response.ok) {
        throw new Error(payload.error ?? 'Failed to create user')
      }

      if (payload.data) {
        setUsers((currentUsers) => [...currentUsers, payload.data as User])
      }

      setSuccessMessage('User created successfully.')
      setFormState(initialFormState)
    } catch (submitError) {
      setErrorMessage(
        submitError instanceof Error ? submitError.message : 'Failed to create user',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasUsers = users.length > 0

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="eyebrow">React + TypeScript + Prisma</div>
        <h1>User registry</h1>
        <p className="hero-copy">
          Create and inspect users through the backend API running in Docker.
        </p>

        <div className="status-row">
          <span className={`status-pill ${isLoading ? 'pending' : 'ready'}`}>
            {isLoading ? 'Loading users' : `${users.length} users loaded`}
          </span>
          <span className="status-pill muted">API: {apiBase}</span>
        </div>

        {errorMessage ? <p className="banner error">{errorMessage}</p> : null}
        {successMessage ? <p className="banner success">{successMessage}</p> : null}
      </section>

      <section className="content-grid">
        <form className="card form-card" onSubmit={handleSubmit}>
          <div className="card-header">
            <h2>Create user</h2>
            <p>Submit a record that matches the Prisma schema exactly.</p>
          </div>

          <div className="field-grid">
            <label>
              First name
              <input
                value={formState.first_name}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    first_name: event.target.value,
                  }))
                }
                placeholder="Asha"
                required
              />
            </label>

            <label>
              Last name
              <input
                value={formState.last_name}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    last_name: event.target.value,
                  }))
                }
                placeholder="Sharma"
                required
              />
            </label>

            <label className="span-2">
              Email
              <input
                type="email"
                value={formState.email}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    email: event.target.value,
                  }))
                }
                placeholder="asha@example.com"
                required
              />
            </label>

            <label>
              Gender
              <select
                value={formState.gender}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    gender: event.target.value as Gender,
                  }))
                }
              >
                <option value="MALE">MALE</option>
                <option value="FEMALE">FEMALE</option>
                <option value="OTHER">OTHER</option>
              </select>
            </label>

            <label>
              Phone
              <input
                value={formState.phone}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    phone: event.target.value,
                  }))
                }
                placeholder="9876543210"
                required
              />
            </label>
          </div>

          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Create user'}
          </button>
        </form>

        <section className="card list-card">
          <div className="card-header">
            <h2>Saved users</h2>
            <p>Fetched from <code>/api/users</code>.</p>
          </div>

          <div className="list-body">
            {isLoading ? <p className="empty-state">Loading from the API...</p> : null}

            {!isLoading && !hasUsers ? (
              <p className="empty-state">No users yet. Add one using the form.</p>
            ) : null}

            {hasUsers ? (
              <div className="user-list">
                {users.map((user) => (
                  <article key={user.id} className="user-row">
                    <div>
                      <h3>
                        {user.first_name} {user.last_name}
                      </h3>
                      <p>{user.email}</p>
                    </div>

                    <div className="user-meta">
                      <span>{user.gender}</span>
                      <span>{user.phone}</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </section>
    </main>
  )
}

export default App
