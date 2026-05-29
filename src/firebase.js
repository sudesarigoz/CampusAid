import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getDatabase } from "firebase/database"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyDjR9xqRzWgeVDT4aE-biCFERXtnUgjClY",
  authDomain: "campusaid-29db3.firebaseapp.com",
  projectId: "campusaid-29db3",
  storageBucket: "campusaid-29db3.firebasestorage.app",
  messagingSenderId: "121137793698",
  appId: "1:121137793698:web:0565aa7262ead06aec25fb",
  measurementId: "G-HEE3Q3T30Q",
  databaseURL:
    "https://campusaid-29db3-default-rtdb.europe-west1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app)
export const database = getDatabase(app)
export const firestore = getFirestore(app)

export default app;
