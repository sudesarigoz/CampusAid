import { useEffect, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { push, ref, serverTimestamp } from "firebase/database"
import { auth, database } from "../firebase"

const categories = ["Tutoring", "Programming", "Design", "Moving", "Music"]

function CreateTask() {
  const [currentUser, setCurrentUser] = useState(null)
  const [message, setMessage] = useState("")
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Tutoring",
    budget: "",
    location: "",
    deadline: ""
  })

  useEffect(() => {
    return onAuthStateChanged(auth, setCurrentUser)
  }, [])

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage("")

    if (!currentUser) {
      setMessage("Please log in before creating a task.")
      return
    }

    await push(ref(database, "tasks"), {
      ...form,
      budget: Number(form.budget) || 0,
      ownerId: currentUser.uid,
      status: "open",
      createdAt: serverTimestamp()
    })

    setForm({
      title: "",
      description: "",
      category: "Tutoring",
      budget: "",
      location: "",
      deadline: ""
    })
    setMessage("Task created successfully")
  }

  return (
    <main className="page-shell">
      <section className="campusaid-glass-card form-card">
        <p className="eyebrow">CampusAid Tasks</p>
        <h1>Create Task</h1>
        <p className="muted">Post academic help, project support, or campus service requests.</p>

        <form onSubmit={handleSubmit} className="form-grid">
          <input value={form.title} onChange={(e) => updateField("title", e.target.value)} placeholder="Title" required />
          <select value={form.category} onChange={(e) => updateField("category", e.target.value)}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
          <textarea value={form.description} onChange={(e) => updateField("description", e.target.value)} placeholder="Description" required />
          <input value={form.budget} onChange={(e) => updateField("budget", e.target.value)} placeholder="Budget" type="number" min="0" required />
          <input value={form.location} onChange={(e) => updateField("location", e.target.value)} placeholder="Location" required />
          <input value={form.deadline} onChange={(e) => updateField("deadline", e.target.value)} type="date" required />
          <button className="campusaid-action-button primary-button" type="submit">Create Task</button>
        </form>

        {message && <p className="success-message">{message}</p>}
      </section>
    </main>
  )
}

export default CreateTask
