import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { onValue, ref } from "firebase/database"
import { database } from "../firebase"
import { LetterAvatar } from "../utils/avatars.jsx"

const categories = ["Tutoring", "Programming", "Design", "Moving", "Music"]

const fallbackTasks = [
  { id: "fallback-1", title: "Math Tutoring Needed", description: "Calculus support before midterms.", category: "Tutoring", budget: 300, ownerName: "Emily" },
  { id: "fallback-2", title: "Help Moving Dorm", description: "Moving support near campus dorms.", category: "Moving", budget: 500, ownerName: "Michael" },
  { id: "fallback-3", title: "Presentation Design", description: "Slide design for a course presentation.", category: "Design", budget: 250, ownerName: "Sarah" }
]

function Home() {
  const [searchTerm, setSearchTerm] = useState("")
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [applications, setApplications] = useState([])

  useEffect(() => {
    const unsubscribe = onValue(ref(database, "tasks"), (snapshot) => {
      const data = snapshot.val() || {}
      setTasks(Object.entries(data).map(([id, task]) => ({ id, ...task })))
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    const unsubscribe = onValue(ref(database, "users"), (snapshot) => {
      const data = snapshot.val() || {}
      setUsers(Object.entries(data).map(([uid, user]) => ({ uid, ...user })))
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    const unsubscribe = onValue(ref(database, "applications"), (snapshot) => {
      const data = snapshot.val() || {}
      setApplications(Object.values(data))
    })

    return unsubscribe
  }, [])

  const visibleTasks = tasks.length > 0 ? tasks : fallbackTasks
  const filteredTasks = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()
    if (!search) return visibleTasks

    return visibleTasks.filter((task) => {
      return [task.title, task.description, task.category]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(search))
    })
  }, [searchTerm, visibleTasks])

  const topHelpers = users.slice(0, 3)

  return (
    <div>
      <div className="campusaid-hero" style={{
        minHeight: "100vh",
        background: "transparent",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        color: "white",
        textAlign: "center",
        padding: "40px 20px"
      }}>
        <div className="campusaid-hero-depth campusaid-hero-depth-one" />
        <div className="campusaid-hero-depth campusaid-hero-depth-two" />
        <div className="campusaid-hero-depth campusaid-hero-depth-three" />
        <div className="campusaid-hero-orb campusaid-hero-orb-one" />
        <div className="campusaid-hero-orb campusaid-hero-orb-two" />
        <div className="campusaid-hero-orb campusaid-hero-orb-three" />

        <h1 className="campusaid-hero-title" style={{ fontSize: "clamp(72px,11vw,132px)", marginBottom: "18px", fontWeight: "bold" }}>
          CampusAid
        </h1>
        <p className="campusaid-hero-subtitle" style={{ fontSize: "clamp(24px,3vw,38px)", marginBottom: "18px" }}>
          Connect. Help. Support.
        </p>
        <p className="campusaid-hero-description" style={{ fontSize: "20px", lineHeight: "1.7", maxWidth: "760px", marginBottom: "34px", color: "#E0F2FE" }}>
          Helping students find academic support, project partners and campus services.
        </p>

        <div className="campusaid-hero-ctas" style={{ display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap", marginBottom: "34px" }}>
          <Link to="/tasks" className="campusaid-hero-cta campusaid-hero-cta-primary" style={{ textDecoration: "none", color: "white", fontWeight: "bold", padding: "16px 24px", borderRadius: "14px" }}>Browse Tasks</Link>
          <Link to="/create-task" className="campusaid-hero-cta campusaid-hero-cta-secondary" style={{ textDecoration: "none", color: "white", fontWeight: "bold", padding: "16px 24px", borderRadius: "14px" }}>Create Task</Link>
        </div>

        <div className="campusaid-hero-search" style={{ background: "rgba(255,255,255,0.15)", padding: "15px", borderRadius: "20px", backdropFilter: "blur(10px)", display: "flex", width: "760px", maxWidth: "92%" }}>
          <input
            type="text"
            placeholder="Search by task title, description, or category..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            style={{ flex: "1", padding: "18px", border: "none", borderRadius: "12px", fontSize: "18px", outline: "none" }}
          />
          <Link to="/tasks" className="campusaid-action-button" style={{ marginLeft: "10px", padding: "18px 30px", borderRadius: "12px", background: "#38BDF8", color: "white", fontSize: "18px", textDecoration: "none", fontWeight: "bold" }}>
            Search
          </Link>
        </div>
      </div>

      <main className="page-shell" style={{ paddingTop: "80px" }}>
        <section>
          <p className="eyebrow">Popular Categories</p>
          <div className="category-grid">
            {categories.map((category) => <Link key={category} to="/tasks" className="campusaid-glass-card category-card">{category}</Link>)}
          </div>
        </section>

        <section>
          <p className="eyebrow">Recent Tasks</p>
          <h2 className="section-title">Find support around campus</h2>
          <div className="dashboard-grid">
            {filteredTasks.slice(0, 6).map((task) => (
              <article key={task.id} className="campusaid-dashboard-card campusaid-glass-card task-card">
                <span className="status-pill">{task.category}</span>
                <h3>{task.title}</h3>
                <p>{task.description}</p>
                <strong>₺{task.budget || 0}</strong>
              </article>
            ))}
          </div>
        </section>

        <section className="stats-grid">
          <div className="campusaid-dashboard-card campusaid-glass-card"><p>Users</p><h2>{users.length}</h2></div>
          <div className="campusaid-dashboard-card campusaid-glass-card"><p>Tasks</p><h2>{tasks.length}</h2></div>
          <div className="campusaid-dashboard-card campusaid-glass-card"><p>Applications</p><h2>{applications.length}</h2></div>
        </section>

        <section>
          <p className="eyebrow">Top Helpers</p>
          <div className="dashboard-grid">
            {(topHelpers.length ? topHelpers : [{ uid: "demo", fullName: "Campus Helper", role: "student" }]).map((user) => (
              <article key={user.uid} className="campusaid-dashboard-card campusaid-glass-card helper-card">
                <LetterAvatar user={user} />
                <div>
                  <h3>{user.fullName || user.username || "Campus Helper"}</h3>
                  <p>{user.role || "student"}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default Home
