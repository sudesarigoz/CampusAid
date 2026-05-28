import { useEffect, useMemo, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { onValue, ref, update } from "firebase/database"
import { auth, database } from "../firebase"
import { createNotification } from "../utils/notifications"

function MyTasks() {
  const [currentUser, setCurrentUser] = useState(null)
  const [tasks, setTasks] = useState([])
  const [applications, setApplications] = useState([])

  useEffect(() => onAuthStateChanged(auth, setCurrentUser), [])

  useEffect(() => {
    if (!currentUser) return undefined

    const unsubscribe = onValue(ref(database, "tasks"), (snapshot) => {
      const data = snapshot.val() || {}
      setTasks(Object.entries(data).map(([id, task]) => ({ id, ...task })).filter((task) => task.ownerId === currentUser.uid))
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined

    const unsubscribe = onValue(ref(database, "applications"), (snapshot) => {
      const data = snapshot.val() || {}
      setApplications(Object.entries(data).map(([id, app]) => ({ id, ...app })).filter((app) => app.ownerId === currentUser.uid))
    })

    return unsubscribe
  }, [currentUser])

  const grouped = useMemo(() => ({
    active: tasks.filter((task) => task.status !== "completed"),
    completed: tasks.filter((task) => task.status === "completed"),
    pending: applications.filter((app) => app.status === "pending")
  }), [applications, tasks])

  const setApplicationStatus = async (application, status) => {
    await update(ref(database, `applications/${application.id}`), { status })
    await createNotification(application.applicantId, {
      type: status === "accepted" ? "application_accepted" : "application_rejected",
      title: status === "accepted" ? "Application accepted" : "Application rejected",
      message: `Your application was ${status}.`
    })
  }

  const completeTask = async (task) => {
    await update(ref(database, `tasks/${task.id}`), { status: "completed" })
  }

  return (
    <main className="page-shell">
      <section>
        <p className="eyebrow">Student Task Support</p>
        <h1 className="page-title">My Tasks</h1>
        <p className="muted">Manage active tasks, completed tasks, and pending requests.</p>
      </section>

      <section className="dashboard-grid">
        <div className="campusaid-glass-card task-column">
          <h2>Active Tasks</h2>
          {grouped.active.length === 0 && <p className="muted">No active tasks.</p>}
          {grouped.active.map((task) => (
            <article key={task.id} className="mini-card">
              <strong>{task.title}</strong>
              <p>Status: Active</p>
              <button onClick={() => completeTask(task)}>Mark Completed</button>
            </article>
          ))}
        </div>

        <div className="campusaid-glass-card task-column">
          <h2>Completed Tasks</h2>
          {grouped.completed.length === 0 && <p className="muted">No completed tasks.</p>}
          {grouped.completed.map((task) => (
            <article key={task.id} className="mini-card">
              <strong>{task.title}</strong>
              <p>Status: Completed</p>
            </article>
          ))}
        </div>

        <div className="campusaid-glass-card task-column">
          <h2>Pending Requests</h2>
          {grouped.pending.length === 0 && <p className="muted">No pending requests.</p>}
          {grouped.pending.map((application) => (
            <article key={application.id} className="mini-card">
              <strong>{tasks.find((task) => task.id === application.taskId)?.title || "Task application"}</strong>
              <p>Status: Pending</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button onClick={() => setApplicationStatus(application, "accepted")}>Accept</button>
                <button onClick={() => setApplicationStatus(application, "rejected")}>Reject</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default MyTasks
