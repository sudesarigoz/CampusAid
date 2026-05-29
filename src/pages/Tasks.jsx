import { useEffect, useMemo, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { onValue, ref, serverTimestamp as databaseServerTimestamp, set } from "firebase/database"
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp as firestoreServerTimestamp, setDoc, where } from "firebase/firestore"
import { auth, database, firestore } from "../firebase"
import { LetterAvatar } from "../utils/avatars.jsx"
import { createNotification } from "../utils/notifications"

const demoTasks = [
  { id: "demo-1", title: "Math Tutoring Needed", description: "Looking for help with calculus before midterms.", category: "Tutoring", budget: 300, location: "METU Library", ownerName: "Eyüp Efe Karakoca", ownerId: "demo-owner-1" },
  { id: "demo-2", title: "Need Help Moving Dorm", description: "Need a student helper for moving boxes.", category: "Moving", budget: 500, location: "Dormitory Area", ownerName: "Tosbik Gökmen", ownerId: "demo-owner-2" },
  { id: "demo-3", title: "Presentation Design", description: "Need clean slides for a class presentation.", category: "Design", budget: 250, location: "Online", ownerName: "İsmet Loğoğlu", ownerId: "demo-owner-3" },
  { id: "demo-4", title: "Python Homework Assistance", description: "Debugging help for Python assignment.", category: "Programming", budget: 400, location: "Computer Center", ownerName: "Semih Sarıgöz", ownerId: "demo-owner-4" },
  { id: "demo-5", title: "Need Guitar Lessons", description: "Beginner guitar practice on campus.", category: "Music", budget: 450, location: "Campus Cafe", ownerName: "Emre Yargıç", ownerId: "demo-owner-5" }
]

const categories = ["All", "Tutoring", "Programming", "Design", "Moving", "Music"]

function Tasks() {
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [currentUser, setCurrentUser] = useState(null)
  const [tasks, setTasks] = useState([])
  const [applications, setApplications] = useState([])
  const [feedback, setFeedback] = useState("")
  const [applicantName, setApplicantName] = useState("")

  useEffect(() => onAuthStateChanged(auth, setCurrentUser), [])

  useEffect(() => {
    if (!currentUser) {
      setApplicantName("")
      return undefined
    }

    const profileRef = ref(database, `users/${currentUser.uid}`)
    const unsubscribe = onValue(profileRef, (snapshot) => {
      const profile = snapshot.val() || {}
      setApplicantName(profile.fullName || profile.name || currentUser.displayName || currentUser.email || "A student")
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    const tasksRef = ref(database, "tasks")
    const unsubscribe = onValue(tasksRef, (snapshot) => {
      const data = snapshot.val() || {}
      const loadedTasks = Object.entries(data).map(([id, task]) => ({ id, ...task }))
      setTasks(loadedTasks)
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    if (!currentUser) {
      setApplications([])
      return undefined
    }

    const applicationsQuery = query(
      collection(firestore, "applications"),
      where("applicantId", "==", currentUser.uid)
    )
    const unsubscribe = onSnapshot(applicationsQuery, (snapshot) => {
      setApplications(snapshot.docs.map((applicationDoc) => ({ id: applicationDoc.id, ...applicationDoc.data() })))
    })

    return unsubscribe
  }, [currentUser])

  const visibleTasks = tasks.length > 0 ? tasks : demoTasks
  const appliedTaskIds = useMemo(() => new Set(applications.map((app) => app.taskId)), [applications])

  const filteredTasks =
    selectedCategory === "All"
      ? visibleTasks
      : visibleTasks.filter((task) => task.category === selectedCategory)

  const applyToTask = async (task) => {
    setFeedback("")

    if (!currentUser) {
      setFeedback("Please log in before applying.")
      return
    }

    if (task.ownerId === currentUser.uid) {
      setFeedback("You cannot apply to your own task.")
      return
    }

    if (appliedTaskIds.has(task.id)) {
      setFeedback("You already applied to this task.")
      return
    }

    const applicationId = `${currentUser.uid}_${task.id}`
    const applicationRef = doc(firestore, "applications", applicationId)
    const existingApplication = await getDoc(applicationRef)

    if (existingApplication.exists()) {
      setFeedback("You already applied to this task.")
      return
    }

    const savedApplicantName = applicantName || currentUser.displayName || currentUser.email || "A student"
    const firestoreApplication = {
      applicantId: currentUser.uid,
      applicantName: savedApplicantName,
      taskId: task.id,
      taskTitle: task.title,
      taskOwnerId: task.ownerId,
      timestamp: firestoreServerTimestamp(),
      status: "pending"
    }
    const databaseApplication = {
      ...firestoreApplication,
      ownerId: task.ownerId,
      createdAt: databaseServerTimestamp(),
      timestamp: databaseServerTimestamp()
    }

    await setDoc(applicationRef, firestoreApplication)
    await set(ref(database, `applications/${applicationId}`), databaseApplication)

    await createNotification(task.ownerId, {
      type: "new_application",
      title: "New application",
      message: `${savedApplicantName} applied to your task`
    })

    setApplications((currentApplications) => [...currentApplications, { taskId: task.id }])
    setFeedback("Application sent successfully")
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "rgba(248,250,252,0.72)",
      padding: "150px 50px 100px 50px"
    }}>
      <div style={{ textAlign: "center", marginBottom: "48px" }}>
        <h1 style={{ fontSize: "60px", color: "#0F172A", marginBottom: "20px" }}>Browse Tasks</h1>
        <p style={{ fontSize: "22px", color: "#555" }}>Discover opportunities around campus</p>
        {feedback && <p className="success-message toast-message" role="status">{feedback}</p>}
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: "20px", flexWrap: "wrap", marginBottom: "48px" }}>
        {categories.map((category) => (
          <button
            key={category}
            className="campusaid-action-button"
            onClick={() => setSelectedCategory(category)}
            style={{
              padding: "14px 28px",
              border: "none",
              borderRadius: "30px",
              background: selectedCategory === category ? "#2563EB" : "white",
              color: selectedCategory === category ? "white" : "#0F172A",
              cursor: "pointer",
              fontWeight: "bold",
              boxShadow: "0 5px 15px rgba(0,0,0,0.08)"
            }}
          >
            {category}
          </button>
        ))}
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(350px,1fr))",
        gap: "35px",
        maxWidth: "1400px",
        margin: "auto"
      }}>
        {filteredTasks.map((task) => {
          const alreadyApplied = false

          return (
            <div className="campusaid-dashboard-card campusaid-glass-card" key={task.id} style={{
              background: "white",
              padding: "35px",
              borderRadius: "30px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
              transition: "0.3s"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
                <span style={{ background: "#DBEAFE", color: "#2563EB", padding: "10px 18px", borderRadius: "20px", fontWeight: "bold" }}>{task.category}</span>
                <span style={{ fontSize: "24px", fontWeight: "bold", color: "#0F172A" }}>₺{task.budget || task.price || 0}</span>
              </div>

              <h2 style={{ fontSize: "30px", marginBottom: "18px", color: "#0F172A" }}>{task.title}</h2>
              <p style={{ color: "#555", lineHeight: "1.8", marginBottom: "24px" }}>{task.description}</p>
              <p style={{ color: "#2563EB", fontWeight: "bold", marginBottom: "28px" }}>Location: {task.location}</p>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <LetterAvatar name={task.ownerName || "Task owner"} />
                  <div>
                    <h4 style={{ color: "#0F172A" }}>{task.ownerName || "Task owner"}</h4>
                    <p style={{ color: "#777", fontSize: "14px" }}>{task.status || "open"}</p>
                  </div>
                </div>

                <button
                  className="campusaid-action-button"
                  onClick={() => applyToTask(task)}
                  disabled={false}
                  style={{
                    padding: "14px 24px",
                    border: "none",
                    borderRadius: "16px",
                    background: alreadyApplied ? "#94A3B8" : "#2563EB",
                    color: "white",
                    fontWeight: "bold",
                    cursor: alreadyApplied ? "not-allowed" : "pointer"
                  }}
                >
                  {alreadyApplied ? "Applied ✓" : "Apply"}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Tasks
