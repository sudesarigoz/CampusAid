import { useEffect, useMemo, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { onValue, push, ref, serverTimestamp } from "firebase/database"
import { collection, onSnapshot, query, where } from "firebase/firestore"
import { auth, database, firestore } from "../firebase"

const statusStyles = {
  pending: { label: "Pending", color: "#92400E", bg: "#FEF3C7" },
  accepted: { label: "Accepted", color: "#166534", bg: "#DCFCE7" },
  rejected: { label: "Rejected", color: "#991B1B", bg: "#FEE2E2" }
}

function MyApplications() {
  const [currentUser, setCurrentUser] = useState(null)
  const [applications, setApplications] = useState([])
  const [tasks, setTasks] = useState({})
  const [message, setMessage] = useState("")

  useEffect(() => onAuthStateChanged(auth, setCurrentUser), [])

  useEffect(() => {
    if (!currentUser) return undefined

    const applicationsQuery = query(
      collection(firestore, "applications"),
      where("applicantId", "==", currentUser.uid)
    )
    const unsubscribe = onSnapshot(applicationsQuery, (snapshot) => {
      setApplications(snapshot.docs.map((applicationDoc) => ({ id: applicationDoc.id, ...applicationDoc.data() })))
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    const tasksRef = ref(database, "tasks")
    const unsubscribe = onValue(tasksRef, (snapshot) => {
      setTasks(snapshot.val() || {})
    })

    return unsubscribe
  }, [])

  const appliedTasks = useMemo(() => {
    return applications.map((application) => ({
      ...application,
      task: tasks[application.taskId]
    }))
  }, [applications, tasks])

  const rateUser = async (application, value) => {
    const taskOwnerId = application.taskOwnerId || application.ownerId
    if (!currentUser || !taskOwnerId) return

    await push(ref(database, `ratings/${taskOwnerId}`), {
      value,
      fromUserId: currentUser.uid,
      taskId: application.taskId,
      createdAt: serverTimestamp()
    })

    setMessage(`Rated ${value} stars.`)
  }

  return (
    <main className="page-shell">
      <section>
        <p className="eyebrow">Your Applications</p>
        <h1 className="page-title">My Applications</h1>
        <p className="muted">Track task applications and their current status.</p>
        {message && <p className="success-message">{message}</p>}
      </section>

      <section className="dashboard-grid">
        {appliedTasks.length === 0 && (
          <div className="campusaid-glass-card empty-state">No applications yet.</div>
        )}

        {appliedTasks.map((application) => {
          const status = statusStyles[application.status] || statusStyles.pending

          return (
            <article key={application.id} className="campusaid-dashboard-card campusaid-glass-card task-card">
              <span className="status-pill" style={{ background: status.bg, color: status.color }}>{status.label}</span>
              <h2>{application.task?.title || application.taskTitle || "Deleted task"}</h2>
              <p>{application.task?.description || "This task is no longer available."}</p>
              <strong>Status: {status.label}</strong>
              {application.status === "accepted" && (
                <div className="rating-actions">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} onClick={() => rateUser(application, value)}>★ {value}</button>
                  ))}
                </div>
              )}
            </article>
          )
        })}
      </section>
    </main>
  )
}

export default MyApplications
