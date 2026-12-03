import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFirestore,collection,getDocs,doc,setDoc,updateDoc} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {initializeAppCheck, ReCaptchaEnterpriseProvider} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js';
const app=initializeApp(window.MARCAO_CONFIG);
initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider('6LfVmz4uAAAAAO3Up4xI4MVVZYk43e-G2GftKgj2'),
  isTokenAutoRefreshEnabled: true
});
const auth=getAuth(app), db=getFirestore(app);
export {auth,db,signInWithEmailAndPassword,onAuthStateChanged,signOut,collection,getDocs,doc,setDoc,updateDoc};
