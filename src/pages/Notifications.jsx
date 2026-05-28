import { useEffect, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { onValue, ref, update } from "firebase/database"
import { auth, database } from "../firebase"

function Notifications() {
  const [currentUser, setCurrentUser] = useState(null)
  const [notifications, setNotifications] = useState([])

  useEffect(() => onAuthStateChanged(auth, setCurrentUser), [])

  useEffect(() => {
    if (!currentUser) {
      setNotifications([])
      return undefined
    }

    const notificationsRef = ref(database, `notifications/${currentUser.uid}`)
    const unsubscribe = onValue(notificationsRef, (snapshot) => {
      const data = snapshot.val() || {}
      setNotifications(
        Object.entries(data)
          .map(([id, notification]) => ({ id, ...notification }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      )
    })

    return unsubscribe
  }, [currentUser])

  const markRead = async (id) => {
    if (!currentUser) return
    await update(ref(database, `notifications/${currentUser.uid}/${id}`), { read: true })
  }

  return (
    <main className="page-shell">
      <section>
        <p className="eyebrow">CampusAid</p>
        <h1 className="page-title">Notifications</h1>
        <p className="muted">Realtime account, task, application, and message updates.</p>
      </section>

      <section className="stats-grid">
        <div className="campusaid-dashboard-card campusaid-glass-card"><p>Unread</p><h2>{notifications.filter((item) => !item.read).length}</h2></div>
        <div className="campusaid-dashboard-card campusaid-glass-card"><p>Total</p><h2>{notifications.length}</h2></div>
      </section>

      <section className="notification-list campusaid-glass-card">
        {notifications.length === 0 && <p className="empty-state">No notifications yet.</p>}
        {notifications.map((notification) => (
          <article key={notification.id} className="notification-row">
            <div className="notification-icon">!</div>
            <div>
              <h2>{notification.title}</h2>
              <p>{notification.message}</p>
              {!notification.read && <button onClick={() => markRead(notification.id)}>Mark read</button>}
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}

export default Notifications
