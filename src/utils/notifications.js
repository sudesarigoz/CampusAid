import { push, ref, serverTimestamp } from "firebase/database"
import { database } from "../firebase"

export const createNotification = async (userId, notification) => {
  if (!userId) return

  await push(ref(database, `notifications/${userId}`), {
    read: false,
    createdAt: serverTimestamp(),
    ...notification
  })
}
