import { useEffect, useMemo, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { get, onValue, ref, remove } from "firebase/database"
import { auth, database } from "../firebase"

function Admin() {
  const [currentUser, setCurrentUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [users, setUsers] = useState({})
  const [tasks, setTasks] = useState({})
  const [applications, setApplications] = useState({})
  const [chats, setChats] = useState({})

  useEffect(() => onAuthStateChanged(auth, async (user) => {
    setCurrentUser(user)
    if (!user) {
      setProfile(null)
      return
    }
    const snapshot = await get(ref(database, `users/${user.uid}`))
    setProfile(snapshot.val() || {})
  }), [])

  useEffect(() => {
    const unsubscribers = [
      onValue(ref(database, "users"), (snapshot) => setUsers(snapshot.val() || {})),
      onValue(ref(database, "tasks"), (snapshot) => setTasks(snapshot.val() || {})),
      onValue(ref(database, "applications"), (snapshot) => setApplications(snapshot.val() || {})),
      onValue(ref(database, "chats"), (snapshot) => setChats(snapshot.val() || {}))
    ]

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }, [])

  const totalMessages = useMemo(() => {
    return Object.values(chats).reduce((count, chat) => count + Object.keys(chat.messages || {}).length, 0)
  }, [chats])

  if (!currentUser || profile?.role !== "admin") {
    return (
      <main className="page-shell">
        <section className="campusaid-glass-card empty-state">Admin access required.</section>
      </main>
    )
  }

  return (
    <main className="page-shell">
      <section>
        <p className="eyebrow">Admin Panel</p>
        <h1 className="page-title">CampusAid Overview</h1>
      </section>

      <section className="stats-grid">
        <div className="campusaid-dashboard-card campusaid-glass-card"><p>Total Users</p><h2>{Object.keys(users).length}</h2></div>
        <div className="campusaid-dashboard-card campusaid-glass-card"><p>Total Tasks</p><h2>{Object.keys(tasks).length}</h2></div>
        <div className="campusaid-dashboard-card campusaid-glass-card"><p>Total Applications</p><h2>{Object.keys(applications).length}</h2></div>
        <div className="campusaid-dashboard-card campusaid-glass-card"><p>Total Messages</p><h2>{totalMessages}</h2></div>
      </section>

      <section className="admin-grid">
        <div className="campusaid-glass-card admin-list">
          <h2>Tasks</h2>
          {Object.entries(tasks).map(([id, task]) => (
            <div key={id} className="admin-row">
              <span>{task.title}</span>
              <button onClick={() => remove(ref(database, `tasks/${id}`))}>Delete</button>
            </div>
          ))}
        </div>

        <div className="campusaid-glass-card admin-list">
          <h2>Users</h2>
          {Object.entries(users).map(([id, user]) => (
            <div key={id} className="admin-row">
              <span>{user.fullName || user.email}</span>
              <button onClick={() => remove(ref(database, `users/${id}`))}>Delete</button>
            </div>
          ))}
        </div>

        <div className="campusaid-glass-card admin-list">
          <h2>Reports</h2>
          <p className="muted">No reports submitted yet.</p>
        </div>
      </section>
    </main>
  )
}

export default Admin
